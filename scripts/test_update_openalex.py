"""Small offline contract test for the daily OpenAlex export."""

import unittest
from unittest.mock import patch

from update_openalex import ORCID, fetch_bundle


class DailyOpenAlexTests(unittest.TestCase):
    def test_filters_records_and_preserves_receipt_year(self):
        author = {
            "id": "https://openalex.org/A12345",
            "orcid": "https://orcid.org/" + ORCID,
            "counts_by_year": [
                {"year": 2024, "works_count": 2, "cited_by_count": 11},
                {"year": 2025, "works_count": 0, "cited_by_count": 19},
            ],
        }
        works = {"meta": {"count": 11}, "results": [
            {"type": "article", "title": f"Paper {i}",
             "doi": f"https://doi.org/10.1000/test.{i}",
             "publication_year": 2024, "publication_date": "2024-06-01",
             "authorships": [{"author": {"orcid": "https://orcid.org/" + ORCID}}],
             "primary_location": {"source": {"display_name": "Test Journal"}},
             "cited_by_count": i}
            for i in range(11)
        ]}
        with patch("update_openalex.request_json", side_effect=[author, works]):
            bundle = fetch_bundle()
        self.assertEqual(len(bundle["records"]), 11)
        self.assertEqual(bundle["records"][10]["citations"], 10)
        by_year = {r["year"]: r["citations"] for r in bundle["annual_citations"]}
        self.assertEqual(by_year[2024], 11)
        self.assertEqual(by_year[2025], 19)
        self.assertNotIn(2011, by_year)


if __name__ == "__main__":
    unittest.main()
