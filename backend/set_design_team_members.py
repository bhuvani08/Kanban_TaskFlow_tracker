#!/usr/bin/env python3
"""Set Design Team (id=2) to only have Mike(3), Sarah(4), David(5)."""
from app import app, db, TeamMember

TARGET_TEAM_ID = 2
NEW_MEMBER_IDS = [3,4,5]

with app.app_context():
    TeamMember.query.filter_by(team_id=TARGET_TEAM_ID).delete()
    for uid in NEW_MEMBER_IDS:
        db.session.add(TeamMember(team_id=TARGET_TEAM_ID, user_id=uid))
    db.session.commit()
    print("Design Team members reset.") 