import sys
import os

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app import create_app
from notifications_api import generate_hackathon_reminders_job


def main():
    app = create_app()
    with app.app_context():
        inserted, err = generate_hackathon_reminders_job()
        if err:
            print("Reminder job failed:", err)
            return 1
        print(f"Reminder job completed. Inserted: {inserted}")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
