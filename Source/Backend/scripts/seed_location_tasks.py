"""
Give every sightseeing location a photo task.

setup_supabase.py only creates tasks for the ~20 landmarks with real coordinates,
so most stops of a trip show an empty "Nhiệm vụ địa điểm" list. This script adds
one PHOTO task to each active "Điểm tham quan" location that has none.

The reference image is the location's own photo (locations_image, lowest
display_order): Gemini compares the player's photo against it, so a placeholder
(picsum.photos) would make every submission fail. Locations without a real
photo are skipped and listed.

    python scripts/seed_location_tasks.py                    # dry run, prints what it would do
    python scripts/seed_location_tasks.py --apply            # writes
    python scripts/seed_location_tasks.py --fix-references   # also repoint existing tasks
                                                             # whose reference is a placeholder
"""
from __future__ import annotations

import argparse
import os
import sys
from datetime import datetime

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BACKEND_DIR)

from dotenv import load_dotenv  # noqa: E402

load_dotenv(os.path.join(BACKEND_DIR, ".env"))

from sqlmodel import Session, select  # noqa: E402

import models as m  # noqa: E402
from database import engine  # noqa: E402

ATTRACTION = "Điểm tham quan"
PLACEHOLDER_HOSTS = ("picsum.photos", "placehold", "via.placeholder", "dummyimage")


def is_placeholder(url: str | None) -> bool:
    return not url or any(h in url for h in PLACEHOLDER_HOSTS)


def location_photo(db: Session, location_id) -> str | None:
    urls = db.exec(
        select(m.LocationsImage.url)
        .where(m.LocationsImage.location_id == location_id)
        .order_by(m.LocationsImage.display_order)
    ).all()
    return next((u for u in urls if not is_placeholder(u)), None)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--apply", action="store_true", help="write to the database (default: dry run)")
    parser.add_argument("--fix-references", action="store_true",
                        help="also replace placeholder reference images of existing photo tasks")
    args = parser.parse_args()

    with Session(engine) as db:
        locations = db.exec(
            select(m.Locations)
            .join(m.LocationCategories, m.LocationCategories.location_id == m.Locations.location_id)
            .join(m.Categories, m.Categories.category_id == m.LocationCategories.category_id)
            .where(m.Categories.category_name == ATTRACTION,
                   m.Locations.is_active == True,  # noqa: E712
                   m.Locations.deleted_at == None)  # noqa: E711
        ).unique().all()
        has_task = set(db.exec(select(m.PhotoTasks.location_id)).all())
        location_ids = {loc.location_id for loc in locations}

        created, skipped = [], []
        for loc in sorted(locations, key=lambda x: x.location_name):
            if loc.location_id in has_task:
                continue
            ref = location_photo(db, loc.location_id)
            if not ref:
                skipped.append(loc.location_name)
                continue
            created.append(loc.location_name)
            if args.apply:
                db.add(m.PhotoTasks(
                    location_id=loc.location_id,
                    title=f"Chụp ảnh tại {loc.location_name}"[:255],
                    description="Chụp một bức ảnh rõ toàn cảnh địa điểm, giống góc của ảnh mẫu, để AI xác minh bạn đã đến đây.",
                    reference_image_url=ref[:500],
                    reward_exp=100,
                    radius_meters=150,
                    difficulty=m.TaskDifficultyEnum.EASY,
                    latitude=loc.latitude,
                    longitude=loc.longitude,
                ))

        fixed, unfixable = [], []
        if args.fix_references:
            for task in db.exec(select(m.PhotoTasks)).all():
                if not is_placeholder(task.reference_image_url):
                    continue
                ref = location_photo(db, task.location_id)
                if not ref:
                    unfixable.append(task.title)
                    continue
                fixed.append(task.title)
                if args.apply:
                    task.reference_image_url = ref[:500]
                    task.updated_at = datetime.utcnow()
                    db.add(task)

        if args.apply:
            db.commit()

    mode = "APPLIED" if args.apply else "DRY RUN (nothing written; add --apply)"
    print(f"== {mode}")
    print(f"sightseeing locations: {len(locations)}, already had a photo task: {len(has_task & location_ids)}")
    print(f"new photo tasks: {len(created)}")
    for n in created[:10]:
        print(f"  + {n}")
    if len(created) > 10:
        print(f"  ... and {len(created) - 10} more")
    if skipped:
        print(f"skipped, no real photo of the location ({len(skipped)}):")
        for n in skipped:
            print(f"  - {n}")
    if args.fix_references:
        print(f"existing tasks repointed to the location's photo: {len(fixed)}")
        for n in unfixable:
            print(f"  ! no real photo for: {n}")


if __name__ == "__main__":
    main()
