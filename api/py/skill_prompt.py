"""Private Vercel function for skill prompt construction."""
import os
import re
import sys
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from nasrinai_ai.endpoint import gate, serve  # noqa: E402
from nasrinai_ai.skill_prompt import build_skill_prompt  # noqa: E402

MAX_BODY = 2048
COMMAND = re.compile(r'[a-z0-9][a-z0-9-]{0,47}')


def _label(value):
    return (isinstance(value, str) and 0 < len(value) <= 120 and value == value.strip()
            and value.isprintable())


def handle(method, headers, body, env=os.environ):
    refused, data = gate(method, headers, body, env, max_body=MAX_BODY)
    if refused:
        return refused
    command, title, group, has_arguments = (data.get(k) for k in ('command', 'title', 'group', 'has_arguments'))
    if (not isinstance(command, str) or not COMMAND.fullmatch(command)
            or not _label(title) or not _label(group) or type(has_arguments) is not bool):
        return 400, {'error': 'bad_request'}
    return 200, {'prompt': build_skill_prompt(command, title, group, has_arguments)}


class handler(BaseHTTPRequestHandler):  # noqa: N801  Vercel requires a top-level handler
    def do_POST(self):
        serve(self, handle, max_body=MAX_BODY)

    do_GET = do_POST

    def log_message(self, *_args):
        pass
