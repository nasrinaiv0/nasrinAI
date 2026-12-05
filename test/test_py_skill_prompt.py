"""Test the private skill endpoint without network access."""
import json
import unittest
from pathlib import Path

from api.py.skill_prompt import MAX_BODY, handle

FIXTURES = json.loads((Path(__file__).parent / 'fixtures' / 'skill-prompt-parity.json').read_text(encoding='utf-8'))
ENV = {'PY_AI_SECRET': 's' * 40}
HEADERS = {'authorization': 'Bearer ' + ENV['PY_AI_SECRET']}


class SkillPrompt(unittest.TestCase):
    def test_prompt_matches_shared_fixture(self):
        for entry in FIXTURES:
            body = json.dumps(entry['request']).encode()
            self.assertEqual(handle('POST', HEADERS, body, ENV), (200, {'prompt': entry['prompt']}))

    def test_endpoint_requires_auth_and_bounds_its_input(self):
        self.assertEqual(handle('POST', {}, b'{}', ENV)[0], 401)
        self.assertEqual(handle('POST', HEADERS, b'{}', {})[0], 503)
        self.assertEqual(handle('GET', HEADERS, b'{}', ENV)[0], 405)
        self.assertEqual(handle('POST', HEADERS, b'x' * (MAX_BODY + 1), ENV)[0], 413)
        for invalid in ({'command': '/sql'}, {'title': 'Injected\nheading'}, {'group': 4}, {'has_arguments': 'true'}):
            data = {**FIXTURES[0]['request'], **invalid}
            self.assertEqual(handle('POST', HEADERS, json.dumps(data).encode(), ENV)[0], 400)
