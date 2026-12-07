import os
import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline


def main() -> None:
    base_dir = os.path.dirname(os.path.abspath(__file__))
    data_path = os.path.join(base_dir, "data", "school_Item.csv")
    models_dir = os.path.join(base_dir, "models")
    os.makedirs(models_dir, exist_ok=True)

    if not os.path.exists(data_path):
        raise FileNotFoundError(f"Dataset not found at {data_path}. Ensure data/school_Item.csv exists.")

    df = pd.read_csv(data_path)
    df = df.dropna(subset=["category"]).copy()

    # Ensure required metadata columns exist
    defaults = {
        "id": "",
        "type": "lost",
        "title": "",
        "description": "",
        "location": "",
        "status": "open",
        "source": "school_Item.csv",
    }
    for col, default_val in defaults.items():
        if col not in df.columns:
            df[col] = default_val
        else:
            df[col] = df[col].fillna(default_val)

    # Ensure searchable text column exists
    if "text" not in df.columns:
        df["text"] = (
            df["title"].astype(str)
            + " "
            + df["description"].astype(str)
            + " "
            + df["location"].astype(str)
        )

    df["text"] = df["text"].fillna("").astype(str).str.strip()
    df = df[df["text"] != ""].reset_index(drop=True)

    X = df["text"]
    y = df["category"].astype(str).str.strip()

    # Stratified split preserves category proportions across train and test sets
    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42,
        stratify=y,
    )

    # Multinomial Naive Bayes classification pipeline with equal class priors
    classifier = Pipeline([
        (
            "tfidf",
            TfidfVectorizer(
                lowercase=True,
                stop_words="english",
                ngram_range=(1, 2),
                min_df=2,
                sublinear_tf=True,
            ),
        ),
        ("nb", MultinomialNB(alpha=0.5, fit_prior=False)),
    ])

    classifier.fit(X_train, y_train)
    y_pred = classifier.predict(X_test)

    acc = accuracy_score(y_test, y_pred)
    print(f"Naive Bayes Test Accuracy: {acc:.4f} ({acc * 100:.2f}%)\n")
    print("Classification Report:")
    print(classification_report(y_test, y_pred, zero_division=0))

    # Fit a dedicated TF-IDF vectorizer across the full corpus for similarity matching
    similarity_vectorizer = TfidfVectorizer(
        lowercase=True,
        stop_words="english",
        ngram_range=(1, 2),
        sublinear_tf=True,
    )
    similarity_matrix = similarity_vectorizer.fit_transform(df["text"])

    record_cols = ["id", "type", "category", "title", "description", "location", "status", "source", "text"]
    model_bundle = {
        "classifier": classifier,
        "similarity_vectorizer": similarity_vectorizer,
        "similarity_matrix": similarity_matrix,
        "records": df[record_cols].to_dict(orient="records"),
    }

    output_model_path = os.path.join(models_dir, "campus_finder_ml.joblib")
    joblib.dump(model_bundle, output_model_path)
    print(f"Saved ML model bundle to: {output_model_path}")


if __name__ == "__main__":
    main()