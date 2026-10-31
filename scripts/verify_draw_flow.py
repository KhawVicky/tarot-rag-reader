from pathlib import Path

from playwright.sync_api import sync_playwright


SCREENSHOT = Path(".superpowers/draw-smoke.png")
MANUAL_SCREENSHOT = Path(".superpowers/reading-layout-smoke.png")


def main() -> None:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1440, "height": 1000})
        page.goto("http://127.0.0.1:5174/draw")
        page.wait_for_load_state("networkidle")

        page.get_by_text("剩余牌堆 · 78 张").wait_for()
        spread_rects = page.locator(".draw-spread-option").evaluate_all(
            "cards => cards.map(card => { const rect = card.getBoundingClientRect(); return {left: rect.left, top: rect.top}; })"
        )
        assert [rect["left"] for rect in spread_rects] == sorted(rect["left"] for rect in spread_rects)
        assert max(rect["top"] for rect in spread_rects) - min(rect["top"] for rect in spread_rects) < 8
        assert page.locator(".deck-fan").count() == 1
        fan_metrics = page.locator(".deck-fan").evaluate("fan => ({clientWidth: fan.clientWidth, scrollWidth: fan.scrollWidth})")
        assert fan_metrics["scrollWidth"] <= fan_metrics["clientWidth"] + 2
        assert page.locator(".deck-card").count() == 78
        center_fan_card = page.locator(".deck-card-visual").nth(39).bounding_box()
        assert center_fan_card["width"] >= 46
        assert center_fan_card["height"] >= 64

        selected_card_name = page.locator(".deck-card").first.get_attribute("data-card-name")
        assert selected_card_name
        page.locator(".deck-card").first.click()
        assert page.locator(".drawn-card-revealed").count() == 1
        assert page.get_by_text("剩余牌堆 · 77 张").is_visible()
        remaining_card_names = page.locator(".deck-card").evaluate_all("cards => cards.map(card => card.dataset.cardName)")
        assert selected_card_name not in remaining_card_names

        page.get_by_role("button", name="三张牌").click()
        page.get_by_text("剩余牌堆 · 78 张").wait_for()
        assert page.locator(".drawn-card-empty").count() == 3

        for _ in range(3):
            page.locator(".deck-card").first.click()

        assert page.locator(".drawn-card-revealed").count() == 3
        assert page.get_by_text("剩余牌堆 · 75 张").is_visible()
        drawn_rects = page.locator(".drawn-card-revealed").evaluate_all(
            "cards => cards.map(card => { const rect = card.getBoundingClientRect(); return {left: rect.left, top: rect.top}; })"
        )
        assert [rect["left"] for rect in drawn_rects] == sorted(rect["left"] for rect in drawn_rects)
        assert max(rect["top"] for rect in drawn_rects) - min(rect["top"] for rect in drawn_rects) < 8
        page.locator(".classic-card-image").first.wait_for()
        page.wait_for_function(
            """() => [...document.querySelectorAll('.classic-card-image')].every((image) => image.complete && image.naturalWidth > 0)"""
        )
        drawn_face_height = page.locator(".drawn-card-revealed .classic-card").first.bounding_box()["height"]
        assert drawn_face_height < 370

        SCREENSHOT.parent.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(SCREENSHOT), full_page=True)

        question_input = page.get_by_placeholder("例如：这段感情未来如何？")
        assert question_input.is_visible()
        submit_button = page.get_by_role("button", name="开始解读")
        assert submit_button.is_visible()
        question_input.fill("这段关系接下来会如何发展？")
        assert submit_button.is_enabled()

        page.goto("http://127.0.0.1:5174/reading")
        page.wait_for_load_state("networkidle")
        page.locator(".draw-spread-option").first.wait_for()
        manual_spread_rects = page.locator(".draw-spread-option").evaluate_all(
            "cards => cards.map(card => { const rect = card.getBoundingClientRect(); return {left: rect.left, top: rect.top}; })"
        )
        assert max(rect["top"] for rect in manual_spread_rects) - min(rect["top"] for rect in manual_spread_rects) < 8
        page.locator(".draw-spread-option").filter(has_text="三张牌").click()
        assert page.locator(".manual-card-slot").count() == 3
        manual_card_rects = page.locator(".manual-card-slot").evaluate_all(
            "cards => cards.map(card => { const rect = card.getBoundingClientRect(); return {left: rect.left, top: rect.top}; })"
        )
        assert [rect["left"] for rect in manual_card_rects] == sorted(rect["left"] for rect in manual_card_rects)
        assert max(rect["top"] for rect in manual_card_rects) - min(rect["top"] for rect in manual_card_rects) < 8

        manual_selects = page.locator(".manual-card-slot select")
        assert manual_selects.count() == 3
        for index in range(3):
            option_value = manual_selects.nth(index).locator("option").nth(1).get_attribute("value")
            assert option_value
            manual_selects.nth(index).select_option(option_value)
        assert page.locator(".manual-card-preview .classic-card-image").count() == 3
        page.wait_for_function(
            """() => [...document.querySelectorAll('.manual-card-preview .classic-card-image')].every((image) => image.complete && image.naturalWidth > 0)"""
        )
        manual_face_height = page.locator(".manual-card-preview").first.bounding_box()["height"]
        assert manual_face_height < 320
        MANUAL_SCREENSHOT.parent.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(MANUAL_SCREENSHOT), full_page=True)
        browser.close()


if __name__ == "__main__":
    main()
