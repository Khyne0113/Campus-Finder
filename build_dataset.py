import os
import pandas as pd


def main() -> None:
    base_dir = os.path.dirname(os.path.abspath(__file__))
    data_dir = os.path.join(base_dir, "data")
    os.makedirs(data_dir, exist_ok=True)

    rows = [
        # Electronics
        ("ITEM-1001", "lost", "Electronics", "Casio Scientific Calculator", "Black fx-991ES Plus with faded silver sticker on back", "Engineering Building Room 204", "open"),
        ("ITEM-1002", "found", "Electronics", "Black Scientific Calculator", "Casio scientific calculator found on wooden desk with small scratch", "Engineering Hall 2nd Floor", "open"),
        ("ITEM-1003", "lost", "Electronics", "USB Flash Drive 64GB", "Metallic silver Kingston 64GB thumb drive on black lanyard", "Computer Lab 1", "open"),
        ("ITEM-1004", "found", "Electronics", "Silver Flash Drive", "64GB metal USB drive plugged into lab PC station 12", "Computer Laboratory 1", "open"),
        ("ITEM-1005", "lost", "Electronics", "Wireless Earbuds Case", "White charging case for wireless earbuds with tiny dent on lid", "Main Library Reading Area", "open"),
        ("ITEM-1006", "found", "Electronics", "White Earbuds Case", "Small white wireless earphone charging case without earbuds inside", "University Library Ground Floor", "open"),

        # IDs & Cards
        ("ITEM-1007", "lost", "IDs & Cards", "Student ID Card", "Laminated university student ID with blue lace lanyard", "Registrar Walkway", "open"),
        ("ITEM-1008", "found", "IDs & Cards", "Campus ID with Blue Lace", "Student identification card and blue braided lanyard near stairs", "Administration Building Steps", "open"),
        ("ITEM-1009", "lost", "IDs & Cards", "ATM Debit Card", "BPI debit card inside a clear plastic card sleeve", "Campus Canteen", "open"),
        ("ITEM-1010", "found", "IDs & Cards", "Bank Card in Sleeve", "Debit card inside transparent holder left on cafeteria table", "Student Canteen", "open"),

        # Bags & Wallets
        ("ITEM-1011", "lost", "Bags & Wallets", "Navy Blue Backpack", "Water-resistant navy backpack with front zipper and side bottle pocket", "Gymnasium Bleachers", "open"),
        ("ITEM-1012", "found", "Bags & Wallets", "Dark Blue Backpack", "Navy fabric school backpack with side mesh pocket near gym exit", "University Gymnasium", "open"),
        ("ITEM-1013", "lost", "Bags & Wallets", "Brown Leather Wallet", "Bi-fold dark brown leather wallet with coin pocket", "Science Complex Lobby", "open"),
        ("ITEM-1014", "found", "Bags & Wallets", "Brown Folded Wallet", "Small brown leather wallet found on bench outside science building", "Science Building Entrance", "open"),

        # Keys & Accessories
        ("ITEM-1015", "lost", "Keys & Accessories", "Dormitory Key Ring", "Two metal keys on a red keychain with small plastic tag", "Covered Court", "open"),
        ("ITEM-1016", "found", "Keys & Accessories", "Keys on Red Keychain", "Set of two keys attached to red strap and tag", "Covered Court Bench", "open"),
        ("ITEM-1017", "lost", "Keys & Accessories", "Eyeglasses in Hard Case", "Black rectangular eyeglasses inside a grey zippered case", "Lecture Hall 3", "open"),
        ("ITEM-1018", "found", "Keys & Accessories", "Glasses Case Grey", "Grey hard-shell case containing black-rimmed glasses", "Academic Building Room 302", "open"),

        # Books & Notes
        ("ITEM-1019", "lost", "Books & Notes", "Digital Logic Notebook", "Spiral notebook with handwritten Karnaugh map and Verilog notes", "ECE Room 105", "open"),
        ("ITEM-1020", "found", "Books & Notes", "Spiral Notes Notebook", "Ruled spiral notebook with circuit diagrams and handwritten notes", "Electronics Lab 105", "open"),
        ("ITEM-1021", "lost", "Books & Notes", "Engineering Textbook", "Thick hardcover mathematics and calculus reference book", "Main Library Table 8", "open"),
        ("ITEM-1022", "found", "Books & Notes", "Hardcover Math Book", "Heavy reference textbook left under library study table", "Main Library 2nd Floor", "open"),

        # Clothing & Gear
        ("ITEM-1023", "lost", "Clothing & Gear", "Grey Hoodie Jacket", "Zip-up heather grey hoodie with drawstring", "Auditorium", "open"),
        ("ITEM-1024", "found", "Clothing & Gear", "Grey Zip Hoodie", "Grey fleece hoodie jacket draped over back seat", "University Auditorium", "open"),
        ("ITEM-1025", "lost", "Clothing & Gear", "Insulated Tumbler", "Matte black 20oz stainless steel water tumbler", "Registrar Waiting Area", "open"),
        ("ITEM-1026", "found", "Clothing & Gear", "Black Metal Tumbler", "Black insulated flask tumbler left near registrar counter", "Registrar Office", "open"),
    ]

    columns = ["id", "type", "category", "title", "description", "location", "status"]
    df = pd.DataFrame(rows, columns=columns)

    for col in columns:
        df[col] = df[col].astype(str).str.strip()

    df["text"] = (
        df["title"] + " " + df["description"] + " " + df["location"]
    ).str.lower().str.replace(r"\s+", " ", regex=True).str.strip()

    output_path = os.path.join(data_dir, "campus_lost_found_dataset.csv")
    df.to_csv(output_path, index=False)

    print(f"Saved {len(df)} campus records to: {output_path}")
    print("\nCategory distribution:")
    print(df["category"].value_counts())


if __name__ == "__main__":
    main()