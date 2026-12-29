import html
import json
import sys
import urllib.request
from pathlib import Path

API_URL = "http://localhost:8000/products?limit=100"
OUTPUT = Path(__file__).resolve().parents[1] / "images" / "products"
PALETTES = [
    ("#fff0dc", "#e98f32", "#39271b"),
    ("#fff4df", "#bd7440", "#33251d"),
    ("#ffecdf", "#d96f42", "#35241d"),
    ("#fff1d2", "#d29a35", "#37281d"),
    ("#ffebe5", "#bb5543", "#35231e"),
    ("#fff2e4", "#a9783f", "#33251c"),
]
BACKGROUNDS = [
    ("#f8f8f7", "#eae9e7"),
    ("#f6f6f5", "#e7e7e5"),
    ("#faf9f7", "#eeece8"),
    ("#f5f5f4", "#e5e5e3"),
    ("#f8f8f6", "#e9e8e4"),
]


def escape(value: object) -> str:
    return html.escape(str(value), quote=True)


def wrap_words(value: str, limit: int = 20) -> list[str]:
    result: list[str] = []
    current = ""
    for word in value.split():
        candidate = f"{current} {word}".strip()
        if current and len(candidate) > limit:
            result.append(current)
            current = word
        else:
            current = candidate
    if current:
        result.append(current)
    return result[:3]


def package_shape(category_id: int, product_name: str, accent: str) -> str:
    name = product_name.lower()
    if category_id in {1, 2, 5}:
        return (
            '<path d="M325 140h250l34 405H291z" fill="#f3e7d0" '
            'stroke="#c9b894" stroke-width="4"/>'
            f'<path d="M325 140h250l9 84H318z" fill="{accent}"/>'
            '<path d="M305 410h290l10 135H295z" fill="#fffdf5" opacity=".82"/>'
            '<path d="M345 158h210" stroke="#fff9e9" stroke-width="5"/>'
        )
    if category_id == 3 or category_id in {7, 9} and any(
        word in name for word in ("oil", "milk", "drink", "water", "juice", "cola")
    ):
        return (
            '<path d="M390 172h120v48l39 42v267q0 26-28 26H379q-28 0-28-26V262'
            'l39-42z" fill="#f5f0e2" stroke="#c6bdab" stroke-width="4"/>'
            f'<path d="M396 154h108v38H396z" fill="{accent}"/>'
            '<path d="M366 358h168v134H366z" fill="#fffdf4" opacity=".86"/>'
            '<path d="M408 174h84" stroke="#fff6e8" stroke-width="6"/>'
        )
    if category_id == 4:
        return (
            '<path d="M358 150h184l22 48-16 351H352l-16-351z" '
            f'fill="{accent}" stroke="#c7bca9" stroke-width="4"/>'
            '<path d="M346 270h208v210H346z" fill="#fffaf0" opacity=".93"/>'
            '<path d="M366 175h168" stroke="#fff5e3" stroke-width="5"/>'
        )
    if category_id == 6:
        return (
            '<path d="M348 155h204v382H348z" fill="#f4ead1" '
            'stroke="#c2b18a" stroke-width="4"/>'
            f'<path d="M348 155h204v77H348z" fill="{accent}"/>'
            '<path d="M365 400h170v98H365z" fill="#fffaf0" opacity=".92"/>'
            '<path d="M380 174h140" stroke="#fff5e3" stroke-width="5"/>'
        )
    if category_id == 7:
        if any(word in name for word in ("egg", "butter", "cheese", "yogurt")):
            return (
                '<path d="M306 301q0-34 34-34h220q34 0 34 34v214q0 30-30 30H336'
                'q-30 0-30-30z" fill="#f4ead4" stroke="#c4b897" stroke-width="4"/>'
                f'<path d="M310 324h280v62H310z" fill="{accent}"/>'
                '<path d="M345 412h210v90H345z" fill="#fffaf0" opacity=".88"/>'
                '<path d="M352 288h196" stroke="#fff9ed" stroke-width="5"/>'
            )
        return (
            '<path d="M380 145h140v45l55 50v280l-38 33H363l-38-33V240l55-50z"'
            ' fill="#fffdf4" stroke="#c7c2ae" stroke-width="4"/>'
            f'<path d="M383 145h137v45H383z M330 330h220v144H330z" fill="{accent}"/>'
            '<path d="M405 166h90" stroke="#fff8e9" stroke-width="5"/>'
        )
    if category_id == 8:
        return (
            '<path d="M330 164q120 22 240 0l-12 367q-108 28-216 0z" '
            f'fill="{accent}" stroke="#c8b49f" stroke-width="4"/>'
            '<path d="M344 320h212v162H344z" fill="#fffaf0" opacity=".94"/>'
            '<path d="M360 180q90 17 180 0" fill="none" stroke="#fff5e4" stroke-width="5"/>'
        )
    if category_id == 10:
        return (
            '<path d="M380 226h140v45l30 35v230q0 25-26 25H376q-26 0-26-25V306'
            'l30-35z" fill="#f5f1e7" stroke="#c7c4b8" stroke-width="4"/>'
            f'<path d="M382 195h136v43H382z" fill="{accent}"/>'
            '<path d="M362 364h176v120H362z" fill="#fffdf6" opacity=".9"/>'
            '<path d="M397 284h106v19H397z" fill="#d8d1c1"/>'
        )
    if category_id == 11:
        return (
            '<path d="M335 159h230l-15 386H350z" fill="#f1ecdf" '
            'stroke="#c5bba8" stroke-width="4"/>'
            f'<path d="M335 159h230l-7 78H342z" fill="{accent}"/>'
            '<path d="M351 340h198v142H351z" fill="#fffaf0" opacity=".92"/>'
            '<path d="M360 179h180" stroke="#fff5e3" stroke-width="5"/>'
        )
    return (
        '<path d="M335 159h230v381H335z" fill="#f4ead8" '
        f'stroke="#c6b89f" stroke-width="4"/><path d="M335 159h230v75H335z" fill="{accent}"/>'
        '<path d="M352 380h196v115H352z" fill="#fffaf0" opacity=".9"/>'
    )


def category_mark(category_id: int) -> str:
    marks = {
        1: '<g fill="#fff6e8"><ellipse cx="437" cy="331" rx="5" ry="12" transform="rotate(-32 437 331)"/><ellipse cx="450" cy="325" rx="5" ry="12"/><ellipse cx="463" cy="331" rx="5" ry="12" transform="rotate(32 463 331)"/><path d="M450 321v34" fill="none" stroke="#fff6e8" stroke-width="3"/></g>',
        2: '<g fill="none" stroke="#fff6e8" stroke-linecap="round" stroke-width="3"><path d="M450 356v-39m0 12q-14-2-14-13m14 23q14-2 14-13m-14 17q-13-2-13-12"/><path d="M443 357h14"/></g>',
        3: '<path d="M450 315c-7 12-18 21-18 32a18 18 0 0 0 36 0c0-11-11-20-18-32Z" fill="#fff6e8"/><path d="M441 348q2 8 9 9" fill="none" stroke="{accent}" stroke-width="3" stroke-linecap="round"/>',
        4: '<g fill="none" stroke="#fff6e8" stroke-linecap="round" stroke-width="3"><path d="M432 352q18-20 36-32m-21 18q-15 1-15-12 13 0 15 12m8-7q0-15 14-16 0 13-14 16m-17 17q-1-13-13-13 0 12 13 13"/></g>',
        5: '<g fill="#fff6e8"><ellipse cx="437" cy="333" rx="8" ry="5" transform="rotate(-28 437 333)"/><ellipse cx="454" cy="326" rx="8" ry="5" transform="rotate(21 454 326)"/><ellipse cx="462" cy="343" rx="8" ry="5" transform="rotate(-14 462 343)"/><ellipse cx="441" cy="349" rx="8" ry="5" transform="rotate(15 441 349)"/></g>',
        6: '<g fill="none" stroke="#fff6e8" stroke-linecap="round" stroke-width="3"><path d="M432 333h33v13a16 16 0 0 1-33 0zm33 4h6a7 7 0 0 1 0 14h-7M440 321q-5-6 0-12m12 12q-5-6 0-12"/></g>',
        7: '<path d="M450 316c-8 12-20 23-20 35a20 20 0 0 0 40 0c0-12-12-23-20-35Z" fill="#fff6e8"/><path d="M440 350q3 8 10 9" fill="none" stroke="{accent}" stroke-width="3" stroke-linecap="round"/>',
        8: '<g fill="#fff6e8"><circle cx="439" cy="329" r="8"/><circle cx="458" cy="325" r="7"/><circle cx="463" cy="344" r="9"/><circle cx="442" cy="349" r="7"/></g><g fill="{accent}"><circle cx="439" cy="329" r="2"/><circle cx="458" cy="325" r="2"/><circle cx="463" cy="344" r="2"/><circle cx="442" cy="349" r="2"/></g>',
        9: '<path d="M434 322h32l-3 34h-26z" fill="#fff6e8"/><path d="M437 337h26l-1 16h-24z" fill="{accent}"/><path d="M442 316h16m-8 0v-7m0 7 6-5" fill="none" stroke="#fff6e8" stroke-width="3" stroke-linecap="round"/>',
        10: '<g fill="none" stroke="#fff6e8" stroke-linecap="round" stroke-width="3"><path d="M450 314v42m-21-21h42m-36-15 30 30m0-30-30 30"/><circle cx="450" cy="335" r="5" fill="#fff6e8"/></g>',
        11: '<g fill="none" stroke="#fff6e8" stroke-linecap="round" stroke-width="3"><path d="M450 314v42m-19-32 38 22m0-22-38 22m19-32 5 7m-5-7-5 7m5 35 5-7m-5 7-5-7m-14-28 9 1m-9-1 3-8m28 8-9 1m9-1-3-8m-28 28 9-1m-9 1 3 8m28-8-9-1m9 1-3 8"/></g>',
    }
    return marks.get(
        category_id,
        '<path d="M450 315 457 329 473 331 461 342 464 358 450 350 436 358 439 342 427 331 443 329Z" fill="#fff6e8"/>',
    ).replace("{accent}", "#e98f32")


def create_packshot(product: dict[str, object], index: int) -> None:
    sku = str(product["sku"])
    brand = str(product.get("attributes", {}).get("brand") or "Noor Select")
    name = str(product["name"])
    category_id = int(product["category_id"])
    background_a, background_b = BACKGROUNDS[(index * 3 + category_id) % len(BACKGROUNDS)]
    _, accent, ink = PALETTES[(index * 7 + category_id) % len(PALETTES)]
    title_lines = wrap_words(name, 19)
    title = "".join(
        f'<tspan x="450" dy="{0 if line_index == 0 else 31}">'
        f"{escape(line)}</tspan>"
        for line_index, line in enumerate(title_lines)
    )
    size = str(product.get("attributes", {}).get("size") or "")
    size_text = escape(size.upper()) if size else "CAREFULLY SELECTED"
    motif = (index * 47 + category_id * 29) % 360
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="900" height="720" viewBox="0 0 900 720" role="img" aria-labelledby="title description">
<title id="title">{escape(brand)} — {escape(name)}</title>
<desc id="description">Original Noor Foods product illustration for {escape(brand)} {escape(name)}.</desc>
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="{background_a}"/><stop offset="1" stop-color="{background_b}"/></linearGradient>
  <linearGradient id="pack" x1="0" y1="0" x2="0.85" y2="1"><stop stop-color="#fffdf7"/><stop offset="1" stop-color="#eae1d2"/></linearGradient>
  <filter id="shadow" x="-35%" y="-25%" width="170%" height="175%"><feDropShadow dx="0" dy="20" stdDeviation="18" flood-color="#21352c" flood-opacity=".17"/></filter>
  <pattern id="grain" width="36" height="36" patternUnits="userSpaceOnUse" patternTransform="rotate({motif})"><circle cx="7" cy="8" r="2" fill="{accent}" opacity=".18"/><path d="M20 24q7-11 13-1" fill="none" stroke="{accent}" stroke-width="2" opacity=".15"/></pattern>
</defs>
<rect width="900" height="720" fill="url(#bg)"/>
<circle cx="450" cy="345" r="310" fill="#fff" opacity=".14"/>
<ellipse cx="450" cy="613" rx="225" ry="28" fill="#4a3322" opacity=".14"/>
<g transform="translate(-247.5 -198) scale(1.55)" filter="url(#shadow)">
{package_shape(category_id, name, accent)}
</g>
<g transform="translate(-247.5 -198) scale(1.55)" font-family="Arial, Helvetica, sans-serif" text-anchor="middle">
  <circle cx="450" cy="337" r="43" fill="{accent}"/>
  {category_mark(category_id)}
  <text x="450" y="424" fill="{ink}" font-size="34" font-weight="700">{escape(brand)}</text>
  <text x="450" y="465" fill="{ink}" font-size="23" font-weight="600">{title}</text>
  <text x="450" y="516" fill="{accent}" font-size="18" font-weight="700" letter-spacing="2">{size_text}</text>
</g>
</svg>"""
    (OUTPUT / f"{sku.lower()}.svg").write_text(svg, encoding="utf-8")


def main() -> None:
    api_url = sys.argv[1] if len(sys.argv) > 1 else API_URL
    with urllib.request.urlopen(api_url, timeout=15) as response:
        products = json.load(response)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for index, product in enumerate(products):
        create_packshot(product, index)
    print(f"Generated {len(products)} product packshots in {OUTPUT}")


if __name__ == "__main__":
    main()
