import json
from pathlib import Path


MAJOR = [
    ("愚人", 0, "风", ["开始", "自由", "未知"]),
    ("魔术师", 1, "风", ["行动", "资源", "创造"]),
    ("女祭司", 2, "水", ["直觉", "静默", "潜意识"]),
    ("女皇", 3, "土", ["滋养", "丰盛", "关系"]),
    ("皇帝", 4, "火", ["结构", "权威", "边界"]),
    ("教皇", 5, "土", ["传统", "学习", "信念"]),
    ("恋人", 6, "风", ["选择", "关系", "价值观"]),
    ("战车", 7, "水", ["意志", "推进", "掌控"]),
    ("力量", 8, "火", ["勇气", "耐心", "温柔的力量"]),
    ("隐士", 9, "土", ["内省", "寻找", "智慧"]),
    ("命运之轮", 10, "火", ["转折", "循环", "机会"]),
    ("正义", 11, "风", ["平衡", "因果", "判断"]),
    ("倒吊人", 12, "水", ["暂停", "换位思考", "牺牲"]),
    ("死神", 13, "水", ["结束", "转化", "释放"]),
    ("节制", 14, "火", ["调和", "疗愈", "整合"]),
    ("恶魔", 15, "土", ["执着", "诱惑", "束缚"]),
    ("高塔", 16, "火", ["冲击", "觉醒", "重建"]),
    ("星星", 17, "风", ["希望", "净化", "愿景"]),
    ("月亮", 18, "水", ["迷雾", "梦境", "不安"]),
    ("太阳", 19, "火", ["清晰", "活力", "成功"]),
    ("审判", 20, "火", ["召唤", "复盘", "更新"]),
    ("世界", 21, "土", ["完成", "整合", "圆满"]),
]

SUITS = {
    "权杖": ("火", ["行动", "热情", "创造力"]),
    "圣杯": ("水", ["情感", "关系", "直觉"]),
    "宝剑": ("风", ["思考", "沟通", "冲突"]),
    "星币": ("土", ["现实", "资源", "稳定"]),
}

NUMBERS = [
    ("一", 1, "新的开端与原始动力"),
    ("二", 2, "选择、互动与平衡"),
    ("三", 3, "扩展、表达与初步成果"),
    ("四", 4, "结构、稳定与停滞风险"),
    ("五", 5, "挑战、变化与调整"),
    ("六", 6, "修复、互助与过渡"),
    ("七", 7, "评估、试炼与策略"),
    ("八", 8, "力量、推进与重复练习"),
    ("九", 9, "接近完成、积累与独处"),
    ("十", 10, "完成、负荷与循环转换"),
]

COURTS = [
    ("侍从", 11, "学习者、消息与新阶段的试探"),
    ("骑士", 12, "推进者、行动方式与动机"),
    ("皇后", 13, "成熟的接纳、滋养与内在管理"),
    ("国王", 14, "成熟的掌控、责任与外在领导"),
]


def card_record(name, arcana, suit, number, element, keywords, theme):
    suit_text = suit or "大阿尔卡那"
    upright = f"{name}正位倾向于显示{theme}以较顺畅的方式展开，提醒当事人看见{keywords[0]}与{keywords[-1]}之间的连接。"
    reversed_meaning = f"{name}逆位可能代表{theme}被延迟、过度或失衡，需要先处理内在阻力、误解或现实条件不足。"
    return {
        "card_name": name,
        "arcana": arcana,
        "suit": suit,
        "number": number,
        "element": element,
        "upright_meaning": upright,
        "reversed_meaning": reversed_meaning,
        "symbols": f"{suit_text}的图像可被理解为{theme}的象征，常提示能量如何在现实、情绪、思想或行动中显现。",
        "character_description": f"牌面人物或核心意象呈现出面对{theme}时的态度：既有可用资源，也有需要觉察的阴影。",
        "general_interpretation": f"{name}围绕{theme}展开，适合用来观察问题中的主要能量、发展阶段与可调整方向。",
        "keywords": keywords,
        "relationships": f"与同元素牌同现时会强化{element or '整合'}能量；与相反元素同现时，可能显示拉扯、补足或需要协调的议题。",
        "numerology": f"数字{number}提示此牌处于{theme}的阶段；若同数字重复，表示该阶段议题被强调。",
        "story_background": f"{name}描述人在{theme}中的一段经验：从觉察到选择，再到承担结果并寻找更成熟的回应。",
    }


def build_cards():
    cards = []
    for name, number, element, keywords in MAJOR:
        cards.append(card_record(name, "major", None, number, element, keywords, "生命课题、心理转折与关键意识"))

    for suit, (element, suit_keywords) in SUITS.items():
        for label, number, theme in NUMBERS:
            name = f"{suit}{label}"
            cards.append(card_record(name, "minor", suit, number, element, suit_keywords + [theme], theme))
        for rank, number, theme in COURTS:
            name = f"{suit}{rank}"
            cards.append(card_record(name, "minor", suit, number, element, suit_keywords + [theme], theme))
    return cards


def main():
    target = Path(__file__).with_name("tarot_cards.zh.json")
    target.write_text(json.dumps(build_cards(), ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {target}")


if __name__ == "__main__":
    main()

