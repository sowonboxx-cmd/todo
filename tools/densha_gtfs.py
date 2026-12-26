#!/usr/bin/env python3
"""毎日電車 (densha/) — copie adaptée de actualiser_gtfs.py (sortie compacte, sans identifiants de course).
Extrait les trains rapides ligne N des données SNCF GTFS.
Usage : python actualiser_gtfs.py --output horaires-live.json
Option --zip fichier.zip pour test hors connexion.
Aucun jeton nécessaire pour ce flux théorique.
"""
import argparse, csv, io, json, zipfile, urllib.request, collections
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo
URL = "https://eu.ftp.opendatasoft.com/sncf/gtfs/transilien-gtfs.zip"
LINE = "IDFM:C01736"
TZ = ZoneInfo("Europe/Paris")
DIRS = {"montparnasse_to_saint_cyr": ("IDFM:71139", "IDFM:73731"),
        "saint_cyr_to_montparnasse": ("IDFM:73731", "IDFM:71139")}
def seconds(s):
    h,m,s = map(int,s.split(":"))
    return h*3600+m*60+s
def clock(s):
    return f"{int(s[:2])%24:02d}"+s[2:]
def generate(z, today, days):
    def records(name):
        return csv.DictReader(io.TextIOWrapper(z.open(name+".txt"),encoding="utf-8-sig"))
    stops = {r["stop_id"]:r for r in records("stops")}
    trips = {r["trip_id"]:r for r in records("trips") if r["route_id"] == LINE}
    if not trips or not all(any(r["parent_station"]==s for r in stops.values()) for pair in DIRS.values() for s in pair):
        raise ValueError("Identifiants ligne/gares absents du GTFS : vérifier le référentiel.")
    stop_times = collections.defaultdict(list)
    for r in records("stop_times"):
        if r["trip_id"] in trips: stop_times[r["trip_id"]].append(r)
    calendar = {r["service_id"]:r for r in records("calendar")} if "calendar.txt" in z.namelist() else {}
    exceptions = {(r["service_id"],r["date"]):r["exception_type"] for r in records("calendar_dates")} if "calendar_dates.txt" in z.namelist() else {}
    def active(s,d):
        k=d.strftime("%Y%m%d")
        if (s,k) in exceptions: return exceptions[s,k]=="1"
        r=calendar.get(s)
        weekday=("monday","tuesday","wednesday","thursday","friday","saturday","sunday")[d.weekday()]
        return bool(r and r["start_date"]<=k<=r["end_date"] and r[weekday]=="1")
    candidates = collections.defaultdict(list)
    line_services = set(t["service_id"] for t in trips.values())
    for tid, stops_tt in stop_times.items():
        stops_tt.sort(key=lambda r:int(r["stop_sequence"]))
        for direction,(origin,destination) in DIRS.items():
            first=next((i for i,r in enumerate(stops_tt) if stops[r["stop_id"]]["parent_station"]==origin and r["pickup_type"]!="1"),None)
            if first is None: continue
            last=next((i for i,r in enumerate(stops_tt) if i>first and stops[r["stop_id"]]["parent_station"]==destination and r["drop_off_type"]!="1"),None)
            if last is None: continue
            a,b=stops_tt[first],stops_tt[last]
            dep,arr=a["departure_time"],b["arrival_time"]
            if not dep or not arr: continue
            dur=seconds(arr)-seconds(dep)
            inter=[stops[r["stop_id"]]["stop_name"] for r in stops_tt[first+1:last]]
            if any("meudon" in name.casefold() for name in inter) or not 0<dur<27*60: continue
            t=trips[tid]
            candidates[direction].append((t["service_id"],{
                "trip_short_name":t["trip_short_name"],"mission":t["trip_headsign"],
                "departure":clock(dep),"arrival":clock(arr),"departure_day_offset":seconds(dep)//86400,
                "arrival_day_offset":seconds(arr)//86400,"duration_seconds":dur,
                "intermediate_stops":inter
            }))
    data={}
    for i in range(-1,days):
        d=today+timedelta(days=i)
        if not any(active(s,d) for s in line_services): continue
        data[d.isoformat()]={}
        for direction in DIRS:
            data[d.isoformat()][direction]=sorted(
                (t for s,t in candidates[direction] if active(s,d)),
                key=lambda t:(t["departure_day_offset"],t["departure"],t["arrival"],t["trip_short_name"]))
    if today.isoformat() not in data:
        raise ValueError("Le flux ne couvre pas aujourd'hui. Conserver le cache précédent et signaler l'échec.")
    if not any(v for d in data.values() for v in d.values()):
        raise ValueError("Aucun train rapide extrait : vérifier les identifiants avant remplacement.")
    return {"schema_version":2,"timezone":"Europe/Paris","source_url":URL,
            "retrieved_at":datetime.now(timezone.utc).isoformat(),"line":LINE,
            "filter":"sans correspondance, pas d'arrêt à Meudon, durée théorique < 27 min",
            "days":data}
def main():
    cli=argparse.ArgumentParser()
    cli.add_argument("--zip",type=Path)
    cli.add_argument("--date",type=date.fromisoformat,default=datetime.now(TZ).date())
    cli.add_argument("--days",type=int,default=21)
    cli.add_argument("--output",type=Path,default=Path("horaires-live.json"))
    args=cli.parse_args()
    if not 1<=args.days<=35: cli.error("--days doit être compris entre 1 et 35")
    if args.zip:
        raw=args.zip.read_bytes()
    else:
        with urllib.request.urlopen(URL,timeout=60) as response:
            raw=response.read(50*1024*1024+1)
        if len(raw)>50*1024*1024: raise ValueError("Flux GTFS trop volumineux.")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        data=generate(z,args.date,args.days)
    tmp=args.output.with_suffix(args.output.suffix+".tmp")
    tmp.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    tmp.replace(args.output)
    print(f"{len(data['days'])} jours extraits dans {args.output}")
if __name__=="__main__":main()
