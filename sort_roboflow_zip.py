from pathlib import Path
import re
import shutil
import zipfile

BASE_DIR = Path(__file__).resolve().parent
ZIP_PATH = Path(r"C:\Users\ADMIN\Downloads\lost-found.v3i.yolov8.zip")
EXTRACT_DIR = BASE_DIR / "_roboflow_extracted"
DATASET_DIR = BASE_DIR / "image_dataset"

CLASS_TO_CATEGORY = {
    "laptop": "electronics",
    "phone": "electronics",
    "cell phone": "electronics",
    "smartphone": "electronics",
    "charger": "electronics",
    "mouse": "electronics",
    "keyboard": "electronics",
    "calculator": "electronics",
    "fan": "electronics",
    "bag": "wallets-bags",
    "backpack": "wallets-bags",
    "wallet": "wallets-bags",
    "purse": "wallets-bags",
    "handbag": "wallets-bags",
    "umbrella": "wallets-bags",
    "glasses": "wallets-bags",
    "eyeglasses": "wallets-bags",
    "sunglasses": "wallets-bags",
    "id": "ids-keys",
    "key": "ids-keys",
    "keys": "ids-keys",
    "lanyard": "ids-keys",
    "book": "books",
    "books": "books",
    "notebook": "books",
    "folder": "books",
    "jacket": "clothing",
    "hoodie": "clothing",
    "shirt": "clothing",
    "uniform": "clothing",
    "cap": "clothing",
    "hat": "clothing",
    "shoes": "clothing",
    "bottle": "personal-gear",
    "water bottle": "personal-gear",
    "tumbler": "personal-gear",
    "mug": "personal-gear",
    "thermos": "personal-gear",
}


import ast


def parse_data_yaml_names(yaml_path: Path) -> list[str]:
    text = yaml_path.read_text(encoding="utf-8", errors="ignore")
    names: list[str] = []

    # 1. Inline list format: names: ['book', 'bottle'] or names: [book, bottle]
    for line in text.splitlines():
        stripped = line.split("#", 1)[0].strip()
        m_inline = re.match(r"^names\s*:\s*(\[.*\])$", stripped)
        if m_inline:
            raw_list = m_inline.group(1)
            try:
                parsed = ast.literal_eval(raw_list)
                if isinstance(parsed, (list, tuple)):
                    return [str(x).strip() for x in parsed if str(x).strip()]
            except Exception:
                inner = raw_list.strip("[]")
                items = [part.strip().strip("'\"") for part in inner.split(",") if part.strip()]
                if items:
                    return items

    # 2. Multi-line list format:
    # names:
    #   - book
    in_names_list = False
    for line in text.splitlines():
        clean = line.split("#", 1)[0].rstrip()
        stripped = clean.strip()
        if re.match(r"^names\s*:\s*$", stripped):
            in_names_list = True
            names = []
            continue
        if in_names_list:
            if not stripped:
                continue
            m = re.match(r"^-\s+(.+)$", stripped)
            if m:
                names.append(m.group(1).strip().strip("'\""))
            elif not line.startswith((" ", "\t")):
                break

    if names:
        return names

    # 3. Indexed dict format:
    # names:
    #   0: book
    indexed: dict[int, str] = {}
    in_names_dict = False
    for line in text.splitlines():
        clean = line.split("#", 1)[0].rstrip()
        stripped = clean.strip()
        if re.match(r"^names\s*:\s*$", stripped):
            in_names_dict = True
            continue
        if in_names_dict:
            if not stripped:
                continue
            m = re.match(r"^(\d+)\s*:\s*(.+)$", stripped)
            if m:
                indexed[int(m.group(1))] = m.group(2).strip().strip("'\"")
            elif not line.startswith((" ", "\t")):
                break

    if indexed:
        return [indexed[i] for i in sorted(indexed)]

    print("---- data.yaml content ----")
    print(text)
    print("---------------------------")
    raise ValueError("Could not parse 'names' from data.yaml")


def main():
    if not ZIP_PATH.exists():
        raise FileNotFoundError(f"ZIP not found: {ZIP_PATH}")

    if EXTRACT_DIR.exists():
        shutil.rmtree(EXTRACT_DIR)
    EXTRACT_DIR.mkdir(parents=True, exist_ok=True)

    with zipfile.ZipFile(ZIP_PATH, "r") as zf:
        zf.extractall(EXTRACT_DIR)

    yaml_files = list(EXTRACT_DIR.rglob("data.yaml"))
    if not yaml_files:
        raise FileNotFoundError("data.yaml not found inside extracted ZIP.")

    class_names = parse_data_yaml_names(yaml_files[0])
    print("Classes in data.yaml:", class_names)

    copied = 0
    skipped = 0

    for label_file in EXTRACT_DIR.rglob("labels/*.txt"):
        content = label_file.read_text(encoding="utf-8", errors="ignore").strip()
        if not content:
            skipped += 1
            continue

        first_line = content.splitlines()[0].strip().split()
        if not first_line:
            skipped += 1
            continue

        try:
            class_idx = int(float(first_line[0]))
            raw_class = class_names[class_idx].strip().lower()
        except (ValueError, IndexError):
            skipped += 1
            continue

        target_cat = CLASS_TO_CATEGORY.get(raw_class)
        if not target_cat:
            skipped += 1
            continue

        images_dir = label_file.parent.parent / "images"
        matching_img = None
        for ext in (".jpg", ".jpeg", ".png", ".webp"):
            candidate = images_dir / f"{label_file.stem}{ext}"
            if candidate.exists():
                matching_img = candidate
                break

        if not matching_img:
            skipped += 1
            continue

        dest_dir = DATASET_DIR / target_cat
        dest_dir.mkdir(parents=True, exist_ok=True)
        shutil.copy2(matching_img, dest_dir / matching_img.name)
        copied += 1

    print(f"Done. Copied {copied} labeled images into '{DATASET_DIR}' (skipped {skipped}).")
    for cat_dir in sorted(DATASET_DIR.iterdir()):
        if cat_dir.is_dir():
            count = len(list(cat_dir.iterdir()))
            print(f"  - {cat_dir.name}: {count} images")


if __name__ == "__main__":
    main()