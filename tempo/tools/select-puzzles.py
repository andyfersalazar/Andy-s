"""Elige candidatos equilibrados por nivel y tema de la base abierta de Lichess (CC0).
Uso: python3 -I tools/select-puzzles.py lichess_db_puzzle.csv.zst candidatos.json   (requiere: pip install zstandard)"""
import io, json, random, sys, collections, zstandard
random.seed(7)
THEMES = "mateIn1 mateIn2 mateIn3 fork pin skewer discoveredAttack hangingPiece backRankMate sacrifice deflection attraction trappedPiece capturingDefender advancedPawn promotion kingsideAttack exposedKing defensiveMove pawnEndgame rookEndgame bishopEndgame knightEndgame queenEndgame zugzwang smotheredMate intermezzo quietMove doubleCheck enPassant underPromotion opening".split()
RARE = {"smotheredMate", "doubleCheck", "enPassant", "underPromotion", "zugzwang", "intermezzo", "capturingDefender", "trappedPiece"}
pool = collections.defaultdict(list); seen = collections.Counter()
f = io.TextIOWrapper(zstandard.ZstdDecompressor().stream_reader(open(sys.argv[1], 'rb'), read_across_frames=True), 'utf8')
next(f)
for line in f:
    x = line.rstrip('\n').split(',')
    try: r, rd, pop, n = int(x[3]), int(x[4]), int(x[5]), int(x[6])
    except (ValueError, IndexError): continue
    if rd > 85 or pop < 90 or n < 400 or len(x[2].split()) > 8: continue
    t = [k for k in x[7].split() if k in THEMES]
    b = min(max(r // 200 * 200, 400), 2600)
    for k in t:
        key = (k, b); seen[key] += 1; cap = 26 if k in RARE else 22
        if len(pool[key]) < cap: pool[key].append((x[0], x[1], x[2], r, t))
        else:
            j = random.randrange(seen[key])
            if j < cap: pool[key][j] = (x[0], x[1], x[2], r, t)
out = {}
for v in pool.values():
    for p in v: out[p[0]] = p
out = sorted(out.values(), key=lambda p: p[3])
json.dump(out, open(sys.argv[2], 'w'))
print(len(out), collections.Counter(p[3] // 200 * 200 for p in out)); print(collections.Counter(k for p in out for k in p[4]))
