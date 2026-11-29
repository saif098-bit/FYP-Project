"""Developer tool: print the callback token for a job, to test the callback endpoints with curl.

Run from the backend folder:   python -m app.tools_job_token <job_id> <attempt>
"""
import sys

from .generation_security import make_job_token
from .generation_settings import gen_settings

if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("usage: python -m app.tools_job_token <job_id> <attempt>")
    if not gen_settings.callbacks_configured:
        sys.exit("N8N_CALLBACK_SECRET (32+ chars) is not set in backend/.env")
    print(make_job_token(gen_settings.n8n_callback_secret, sys.argv[1], int(sys.argv[2])))
