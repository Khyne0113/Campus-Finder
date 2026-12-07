import os
import re
import pandas as pd

TARGET_CATEGORIES = [
    "Electronics",
    "IDs & Cards",
    "Bags & Wallets",
    "Keys & Accessories",
    "Books & Notes",
    "Clothing & Gear",
]

MAX_METRO_PER_CATEGORY = 600


def map_metro_category(item_name: str, description: str) -> str | None:
    text = f"{item_name or ''} {description or ''}".lower()

    if re.search(r"\b(id|card|cards|aadhar|pan|license|licence|atm|debit|credit|passport|pass)\b", text):
        return "IDs & Cards"
    if re.search(
        r"\b(phone|mobile|earbuds|earbud|earphone|earphones|charger|cable|powerbank|power bank|laptop|tablet|ipad|watch|smartwatch|calculator|usb|pendrive|pen drive|camera|headphone|headphones|speaker|kindle)\b",
        text,
    ):
        return "Electronics"
    if re.search(
        r"\b(bag|bags|backpack|purse|wallet|wallets|pouch|luggage|suitcase|handbag|sling|tote|rucksack|briefcase)\b",
        text,
    ):
        return "Bags & Wallets"
    if re.search(
        r"\b(key|keys|keychain|ring|chain|spectacles|glasses|eyeglasses|sunglasses|goggles|umbrella|cap|belt|bracelet|bangle)\b",
        text,
    ):
        return "Keys & Accessories"
    if re.search(
        r"\b(book|books|notebook|notebooks|note|notes|diary|register|file|files|document|documents|folder|textbook|copy|copies)\b",
        text,
    ):
        return "Books & Notes"
    if re.search(
        r"\b(jacket|hoodie|shirt|t-shirt|tshirt|pant|pants|jeans|trouser|trousers|cloth|clothes|clothing|sweater|coat|shawl|stole|scarf|dupatta|shoe|shoes|sandal|slipper|bottle|flask|tumbler|tiffin|lunch\s*box|helmet)\b",
        text,
    ):
        return "Clothing & Gear"

    return None


def main() -> None:
    base_dir = os.path.dirname(os.path.abspath(__file__))
    data_dir = os.path.join(base_dir, "data")
    campus_csv = os.path.join(data_dir, "campus_lost_found_dataset.csv")
    metro_csv = os.path.join(data_dir, "delhimetrorail (1).csv")
    output_csv = os.path.join(data_dir, "combined_lost_found_dataset.csv")

    campus_df = pd.read_csv(campus_csv) if os.path.exists(campus_csv) else pd.DataFrame()
    if not campus_df.empty:
        campus_df["source"] = "campus"

    metro_df = pd.DataFrame()
    if os.path.exists(metro_csv):
        metro_raw = pd.read_csv(metro_csv)
        mapped_rows = []

        for idx, row in metro_raw.iterrows():
            raw_name = "" if pd.isna(row.get("item_name")) else str(row.get("item_name")).strip()
            raw_desc = "" if pd.isna(row.get("description")) else str(row.get("description")).strip()
            station = "" if pd.isna(row.get("station_name")) else str(row.get("station_name")).strip()

            category = map_metro_category(raw_name, raw_desc)
            if not category:
                continue

            title = raw_name if raw_name else raw_desc[:60]
            description = raw_desc if raw_desc else raw_name
            location = f"Metro Station - {station}" if station else "Campus General"

            mapped_rows.append({
                "id": f"METRO-{idx + 1:05d}",
                "type": "found",
                "category": category,
                "title": title,
                "description": description,
                "location": location,
                "status": "open",
                "source": "delhi_metro",
            })

        mapped_df = pd.DataFrame(mapped_rows)
        balanced = []
        for cat in TARGET_CATEGORIES:
            subset = mapped_df[mapped_df["category"] == cat]
            if len(subset) > MAX_METRO_PER_CATEGORY:
                subset = subset.sample(n=MAX_METRO_PER_CATEGORY, random_state=42)
            balanced.append(subset)
        metro_df = pd.concat(balanced, ignore_index=True)

    combined = pd.concat([campus_df, metro_df], ignore_index=True)

    for col in ["type", "category", "title", "description", "location", "status", "source"]:
        combined[col] = combined[col].fillna("").astype(str).str.strip()

    combined = combined[combined["category"].isin(TARGET_CATEGORIES)]
    combined = combined[(combined["title"] != "") | (combined["description"] != "")]

    combined["text"] = (
        combined["title"] + " " + combined["description"] + " " + combined["location"]
    ).str.lower().str.replace(r"\s+", " ", regex=True).str.strip()

    combined = combined.sort_values(
        by="source",
        key=lambda s: s.map({"campus": 0, "delhi_metro": 1}).fillna(2),
    )
    combined = combined.drop_duplicates(subset=["category", "text"], keep="first").reset_index(drop=True)

    combined.to_csv(output_csv, index=False)

    print(f"Saved {len(combined)} combined rows to: {output_csv}")
    print("\nCounts by source:")
    print(combined["source"].value_counts())
    print("\nCounts by category:")
    print(combined["category"].value_counts())


if __name__ == "__main__":
    main()