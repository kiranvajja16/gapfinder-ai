from pypdf import PdfReader

def extract_pdf_text(file_path: str):
    """
    Extract text from a PDF file page by page.
    """

    reader = PdfReader(file_path)

    extracted_pages = []

    for page_number, page in enumerate(reader.pages,start = 1):
        text = page.extract_text() or ""

        extracted_pages.append({
            "page_number":page_number,
            "text":text
        })

    return extracted_pages


def chunk_text(text: str, chunk_size: int = 800, overlap: int = 100):
    """
    Split text into smaller chunks with overlapping content.
    """

    if chunk_size <= 0 or overlap < 0 or overlap >= chunk_size:
        raise ValueError("Invalid chunk_size or overlap")

    chunks = []
    start = 0

    while start < len(text):
        end = min(start + chunk_size, len(text))

        chunk = text[start:end].strip()

        if chunk:
            chunks.append(chunk)

        if end == len(text):
            break

        start = end - overlap

    return chunks


def process_pdf(file_path: str, filename: str, user_id: int):
    """
    Extract PDF text and create chunks with metadata.
    """

    pages = extract_pdf_text(file_path)

    all_chunks = []

    for page in pages:
        page_chunks = chunk_text(page["text"])

        for index, chunk in enumerate(page_chunks, start=1):
            all_chunks.append({
                "text": chunk,
                "metadata": {
                    "filename": filename,
                    "page_number": page["page_number"],
                    "chunk_index": index,
                    "user_id": user_id
                }
            })

    return {
        "total_pages": len(pages),
        "total_chunks": len(all_chunks),
        "chunks": all_chunks
    }
