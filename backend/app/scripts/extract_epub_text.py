import html
import re
import zipfile
from pathlib import Path
from xml.etree import ElementTree

from bs4 import BeautifulSoup

from app.config import ROOT_DIR


EPUB_PATH = Path(
    r"c:\Users\khawv\Downloads\塔羅葵花寶典12周年紀念版從牌義、牌陣到解牌入門 (向日葵) (z-library.sk, 1lib.sk, z-lib.sk).epub"
)
OUTPUT_PATH = ROOT_DIR / "knowledge_base" / "source_text" / "tarot_epub_extracted.txt"


def _container_opf_path(epub: zipfile.ZipFile) -> str:
    container = ElementTree.fromstring(epub.read("META-INF/container.xml"))
    rootfile = container.find(".//{urn:oasis:names:tc:opendocument:xmlns:container}rootfile")
    if rootfile is None:
        raise ValueError("EPUB container.xml does not declare a rootfile.")
    return rootfile.attrib["full-path"]


def _spine_item_paths(epub: zipfile.ZipFile, opf_path: str) -> list[str]:
    opf_xml = ElementTree.fromstring(epub.read(opf_path))
    namespace = {"opf": "http://www.idpf.org/2007/opf"}
    manifest = {
        item.attrib["id"]: item.attrib["href"]
        for item in opf_xml.findall(".//opf:manifest/opf:item", namespace)
        if item.attrib.get("href")
    }
    base = Path(opf_path).parent
    paths: list[str] = []
    for itemref in opf_xml.findall(".//opf:spine/opf:itemref", namespace):
        href = manifest.get(itemref.attrib.get("idref", ""))
        if href and href.lower().endswith((".xhtml", ".html", ".htm")):
            paths.append(str((base / href).as_posix()))
    return paths


def _html_to_text(raw: bytes) -> str:
    soup = BeautifulSoup(raw, "html.parser")
    for node in soup(["script", "style", "nav"]):
        node.decompose()
    text = soup.get_text("\n")
    text = html.unescape(text)
    lines = [line.strip() for line in text.splitlines()]
    text = "\n".join(line for line in lines if line)
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def extract_epub_text(epub_path: Path, output_path: Path) -> int:
    if not epub_path.exists():
        raise FileNotFoundError(f"EPUB not found: {epub_path}")

    with zipfile.ZipFile(epub_path) as epub:
        opf_path = _container_opf_path(epub)
        html_paths = _spine_item_paths(epub, opf_path)
        if not html_paths:
            html_paths = [name for name in epub.namelist() if name.lower().endswith((".xhtml", ".html", ".htm"))]

        sections: list[str] = []
        for path in html_paths:
            if path in epub.namelist():
                text = _html_to_text(epub.read(path))
                if text:
                    sections.append(text)

    if not sections:
        raise ValueError("No extractable text found in EPUB.")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text("\n\n---\n\n".join(sections), encoding="utf-8")
    return sum(len(section) for section in sections)


def main() -> None:
    total_chars = extract_epub_text(EPUB_PATH, OUTPUT_PATH)
    print(f"Extracted EPUB text characters: {total_chars}")
    print(f"Output: {OUTPUT_PATH}")
    print("Set TAROT_SOURCE_TEXT to this output path before rebuilding the RAG index.")


if __name__ == "__main__":
    main()
