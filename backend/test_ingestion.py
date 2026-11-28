
from ingestion import extract_pdf_text

pdf_path = "sample.pdf"

pages = extract_pdf_text(pdf_path)

for page in pages:
    print(f"\nPage {page['page_number']}")
    print(page["text"])
