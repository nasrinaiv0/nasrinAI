"""Find image candidates in a source page. The Node service fetches and validates the image."""

import re

from .read_link import check_url, resolve


_TAG = re.compile(r"<meta\b[^>]*>", re.IGNORECASE)
_KEY = re.compile(r"""\b(?:property|name)\s*=\s*["']([^"']+)["']""", re.IGNORECASE)
_CONTENT = re.compile(r"""\bcontent\s*=\s*["']([^"']+)["']""", re.IGNORECASE)
_IMAGE_TAGS = {"og:image", "og:image:url", "twitter:image", "twitter:image:src"}


def preview_image_urls(html: str, page_url: str) -> list[str]:
    base = check_url(page_url)
    if not base:
        return []
    image_urls = []
    for tag in _TAG.finditer(html):
        key = _KEY.search(tag[0])
        if not key or key[1].strip().lower() not in _IMAGE_TAGS:
            continue
        content = _CONTENT.search(tag[0])
        image = resolve(base, content[1].replace("&amp;", "&")) if content else None
        if image and image.href not in image_urls:
            image_urls.append(image.href)
            if len(image_urls) == 3:
                break
    return image_urls
