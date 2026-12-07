import os
import re
import joblib
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity


class CampusMLEngine:
    def __init__(self, model_path: str | None = None) -> None:
        base_dir = os.path.dirname(os.path.abspath(__file__))
        self.model_path = model_path or os.path.join(base_dir, "models", "campus_finder_ml.joblib")
        self.bundle = None
        self.classifier = None
        self.similarity_vectorizer = None
        self.similarity_matrix = None
        self.records = []
        self.load()

    def load(self) -> None:
        if not os.path.exists(self.model_path):
            raise FileNotFoundError(f"Model bundle not found at {self.model_path}. Run train_ml.py first.")
        self.bundle = joblib.load(self.model_path)
        self.classifier = self.bundle["classifier"]
        self.similarity_vectorizer = self.bundle["similarity_vectorizer"]
        self.similarity_matrix = self.bundle["similarity_matrix"]
        self.records = self.bundle.get("records", [])

    @staticmethod
    def build_query_text(title: str = "", description: str = "", location: str = "") -> str:
        raw = f"{title or ''} {description or ''} {location or ''}".lower()
        return re.sub(r"\s+", " ", raw).strip()

    def classify_item(self, title: str = "", description: str = "", location: str = "") -> dict:
        query_text = self.build_query_text(title, description, location)
        if not query_text:
            return {"category": "Electronics", "confidence": 0.0, "probabilities": {}}

        predicted_category = str(self.classifier.predict([query_text])[0])
        probs = self.classifier.predict_proba([query_text])[0]
        classes = [str(c) for c in self.classifier.classes_]

        prob_map = {cls: round(float(p), 4) for cls, p in zip(classes, probs)}
        confidence = prob_map.get(predicted_category, 0.0)

        return {
            "category": predicted_category,
            "confidence": confidence,
            "probabilities": dict(sorted(prob_map.items(), key=lambda item: item[1], reverse=True)),
        }

    def score_candidates(
        self,
        title: str = "",
        description: str = "",
        location: str = "",
        candidates: list[dict] | None = None,
        top_k: int = 5,
        min_score: float = 0.15,
        filter_type: str | None = None,
    ) -> list[dict]:
        query_text = self.build_query_text(title, description, location)
        if not query_text or not candidates:
            return []

        filtered = []
        corpus_texts = []
        for item in candidates:
            if filter_type and str(item.get("type", "")).lower() != str(filter_type).lower():
                continue
            cand_text = self.build_query_text(
                item.get("title", ""),
                item.get("description", ""),
                item.get("location", ""),
            )
            if cand_text:
                filtered.append(item)
                corpus_texts.append(cand_text)

        if not corpus_texts:
            return []

        all_texts = [query_text] + corpus_texts
        tfidf_matrix = self.similarity_vectorizer.transform(all_texts)
        scores = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()
        ranked_indices = np.argsort(scores)[::-1]

        matches = []
        for idx in ranked_indices:
            score = float(scores[idx])
            if score < min_score:
                break
            item = dict(filtered[int(idx)])
            item["similarity"] = round(score, 4)
            matches.append(item)
            if len(matches) >= top_k:
                break

        return matches

    def find_similar_items(
        self,
        title: str = "",
        description: str = "",
        location: str = "",
        top_k: int = 5,
        min_score: float = 0.15,
        filter_type: str | None = None,
    ) -> list[dict]:
        query_text = self.build_query_text(title, description, location)
        if not query_text or self.similarity_matrix is None or not self.records:
            return []

        query_vec = self.similarity_vectorizer.transform([query_text])
        scores = cosine_similarity(query_vec, self.similarity_matrix).flatten()
        ranked_indices = np.argsort(scores)[::-1]

        matches = []
        for idx in ranked_indices:
            score = float(scores[idx])
            if score < min_score:
                break

            rec = self.records[int(idx)]
            if filter_type and str(rec.get("type", "")).lower() != filter_type.lower():
                continue

            matches.append({
                "id": rec.get("id"),
                "type": rec.get("type"),
                "category": rec.get("category"),
                "title": rec.get("title"),
                "description": rec.get("description"),
                "location": rec.get("location"),
                "status": rec.get("status"),
                "source": rec.get("source"),
                "similarity": round(score, 4),
            })

            if len(matches) >= top_k:
                break

        return matches


if __name__ == "__main__":
    engine = CampusMLEngine()
    sample_cls = engine.classify_item(
        title="Casio Scientific Calculator",
        description="Black scientific calculator near engineering building",
        location="Engineering Hall",
    )
    print("Classification test:", sample_cls)

    sample_matches = engine.find_similar_items(
        title="Black Scientific Calculator",
        description="Casio calculator found on desk",
        location="Engineering",
        top_k=3,
    )
    print("Top matches:", sample_matches)