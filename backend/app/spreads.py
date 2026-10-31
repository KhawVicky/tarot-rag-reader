from app.models import Spread


SPREADS: list[Spread] = [
    Spread(id="single", name="单张牌", positions=["核心讯息"], description="快速聚焦问题当前能量。"),
    Spread(id="three_cards", name="三张牌", positions=["第一张", "第二张", "第三张"], description="开放式三张牌综合解读。"),
    Spread(id="past_present_future", name="过去 / 现在 / 未来", positions=["过去", "现在", "未来"], description="观察事件的时间线变化。"),
    Spread(id="situation_challenge_advice", name="现状 / 挑战 / 建议", positions=["现状", "挑战", "建议"], description="聚焦当下处境、阻力与行动方向。"),
]


def get_spread(spread_id: str) -> Spread:
    for spread in SPREADS:
        if spread.id == spread_id:
            return spread
    raise KeyError(spread_id)

