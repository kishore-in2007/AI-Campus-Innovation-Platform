import smtplib
from email.message import EmailMessage
from datetime import datetime, date
from config import Config


def _days_until(deadline):
    if not deadline:
        return None
    if isinstance(deadline, datetime):
        d = deadline.date()
    elif isinstance(deadline, date):
        d = deadline
    else:
        try:
            d = datetime.strptime(str(deadline), "%Y-%m-%d").date()
        except Exception:
            return None
    return (d - date.today()).days


def build_hackathon_email(hackathon, skills_gained=None, social_proof="Last time 80+ teams participated."):
    subject = "Build + Win Prizes | 48-Hour Hackathon"
    deadline = hackathon.get("deadline")
    deadline_str = str(deadline) if deadline else "TBD"
    days_left = _days_until(deadline)
    countdown = f"in {days_left} days" if days_left is not None else "soon"

    first_line = "Limited seats, deadline Friday"
    prize = hackathon.get("rewards") or "Prizes & certificates"
    eligibility = hackathon.get("eligibility") or "All students with interest in tech & innovation"
    skills = skills_gained or "Teamwork, rapid prototyping, pitching"

    body = f"""\
{first_line}

{hackathon.get('title', 'Hackathon')} is live.

- Prize: {prize}
- Skills gained: {skills}
- Eligible students: {eligibility}

{social_proof}

Deadline: {deadline_str} ({countdown})

Apply now in the Campus Innovation Platform.
"""
    return subject, body


def send_email(to_emails, subject, body_text):
    if not Config.SMTP_HOST or not Config.SMTP_FROM:
        raise RuntimeError("SMTP not configured")

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = Config.SMTP_FROM
    msg["To"] = ", ".join(to_emails)
    msg.set_content(body_text)

    with smtplib.SMTP(Config.SMTP_HOST, Config.SMTP_PORT) as server:
        if Config.SMTP_USE_TLS:
            server.starttls()
        if Config.SMTP_USER:
            server.login(Config.SMTP_USER, Config.SMTP_PASSWORD)
        server.send_message(msg)
