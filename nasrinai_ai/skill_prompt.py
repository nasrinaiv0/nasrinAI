"""Build the system note for a catalogued NasrinAI skill."""


def build_skill_prompt(command: str, title: str, group: str, has_arguments: bool) -> str:
    prompt = (
        f'\n\nThe person used the slash command /{command} (skill: {title}; area: {group}). '
        'Apply that skill to the request and available conversation context. Complete the parts that can be done, '
        'state any assumption that changes the result, and ask only for essential missing information.'
    )
    if not has_arguments:
        prompt += (' If the conversation does not give you a task for this skill, briefly say what this skill does '
                   'with one concrete example of how to use it.')
    return prompt
