import pymupdf


def split_long_text(text, chunk_size):
    """
    Split an unusually long paragraph into smaller pieces.
    Prefer splitting at word boundaries.
    """

    words = text.split()
    pieces = []
    current_piece = ""

    for word in words:

        if not current_piece:
            current_piece = word

        elif len(current_piece) + len(word) + 1 <= chunk_size:
            current_piece += " " + word

        else:
            pieces.append(current_piece)
            current_piece = word

    if current_piece:
        pieces.append(current_piece)

    return pieces




def get_overlap_text(text, overlap):
    """
    Get the last part of a chunk for the next chunk.
    Avoid cutting a word in half.
    """

    if len(text) <= overlap:
        return text

    overlap_text = text[-overlap:]

    # Move forward to the next word boundary
    first_space = overlap_text.find(" ")

    if first_space != -1:
        overlap_text = overlap_text[first_space + 1:]

    return overlap_text.strip()


def split_into_chunks(text_blocks, chunk_size=1000, overlap=150):

    chunks = []
    current_chunk = ""

    for block in text_blocks:

        block = block.strip()

        if not block:
            continue

        # Split a block if it is larger than the chunk limit
        if len(block) > chunk_size:

            if current_chunk:
                chunks.append(current_chunk)
                current_chunk = ""

            smaller_pieces = split_long_text(block, chunk_size)

            for piece in smaller_pieces:

                if current_chunk:
                    chunks.append(current_chunk)

                current_chunk = piece

            continue

        # Check whether the next block fits
        if not current_chunk:

            current_chunk = block

        elif len(current_chunk) + 2 + len(block) <= chunk_size:

            current_chunk += "\n\n" + block

        else:

            chunks.append(current_chunk)

            overlap_text = get_overlap_text(current_chunk, overlap)

            new_chunk = overlap_text + "\n\n" + block

            if len(new_chunk) <= chunk_size:
                current_chunk = new_chunk
            else:
                current_chunk = block

    if current_chunk:
        chunks.append(current_chunk)

    return chunks


def extract_and_chunk_pdf(pdf_path):

    document = pymupdf.open(pdf_path)

    all_chunks = []

    for page_number, page in enumerate(document, start=1):

        # Extract separate text blocks from the page
        page_blocks = page.get_text("blocks", sort=True)

        text_blocks = []

        for block in page_blocks:

            block_text = block[4].strip()

            if not block_text:
                continue

            # Remove repeated PDF header and footer
            if "Vertexon LMS - Sample Course Material" in block_text:
                continue

            if block_text == f"Page {page_number}":
                continue

            text_blocks.append(block_text)

        page_chunks = split_into_chunks(
            text_blocks,
            chunk_size=1000,
            overlap=80
        )

        for chunk_index, chunk_text in enumerate(page_chunks, start=1):

            chunk_data = {
                "page_number": page_number,
                "chunk_index": chunk_index,
                "text": chunk_text,
                "character_count": len(chunk_text)
            }

            all_chunks.append(chunk_data)

    document.close()

    return all_chunks


# PDF file path
pdf_path = r"C:\Users\PRITHVI RAJ PUROHIT\Downloads\vertexon_django_sample_course.pdf"

# Process PDF
chunks = extract_and_chunk_pdf(pdf_path)

# Display results
print("Total chunks created:", len(chunks))

for chunk in chunks:

    print("\n" + "=" * 60)

    print("Page:", chunk["page_number"])
    print("Chunk:", chunk["chunk_index"])
    print("Characters:", chunk["character_count"])

    print("\nChunk text:")
    print(chunk["text"])

