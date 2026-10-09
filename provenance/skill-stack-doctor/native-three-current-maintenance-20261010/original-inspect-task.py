from inspect_ai import Task, task
from inspect_ai.dataset import Sample
from inspect_ai.solver import generate
from inspect_ai.scorer import match


@task
def local_market_contract():
    return Task(
        dataset=[
            Sample(input="Describe point-in-time market data availability.", target="Default output from mockllm/model"),
            Sample(input="Describe tenant entitlement before factor retrieval.", target="Default output from mockllm/model"),
            Sample(input="Describe deterministic portfolio replay metadata.", target="Default output from mockllm/model"),
        ],
        solver=generate(),
        scorer=match(location="exact"),
    )
