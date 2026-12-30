#!/usr/bin/env python3
"""
স্ট্যাটিক যাচাই (কোড চালানো ছাড়া): প্রজেক্টের রুট ফোল্ডার থেকে `python3 tools/static-check.py` চালান।
এটি আসল `next build`/`tsc`-এর বিকল্প নয়; শুধু কিছু সাধারণ ভুল ধরে।
"""
import glob, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
problems = []

# ---------- TS/TSX ----------
files = []
for d, _, fs in os.walk(ROOT):
    if "node_modules" in d or "/.next" in d:
        continue
    for f in fs:
        if f.endswith((".ts", ".tsx")):
            files.append(os.path.join(d, f))
exists = set(files)

def resolve(spec):
    base = os.path.join(ROOT, "src", spec[2:])
    for c in (base + ".ts", base + ".tsx", os.path.join(base, "index.ts"), os.path.join(base, "index.tsx")):
        if c in exists:
            return c

cache = {}
def exports(path):
    if path in cache:
        return cache[path]
    src = open(path, encoding="utf-8").read()
    names = set()
    for m in re.finditer(r"export\s+(?:async\s+)?(?:function|const|let|class|type|interface|enum)\s+([A-Za-z0-9_$]+)", src):
        names.add(m.group(1))
    for m in re.finditer(r"export\s*\{([^}]*)\}", src):
        for part in m.group(1).split(","):
            part = part.strip()
            if part:
                names.add(part.split(" as ")[-1].strip())
    cache[path] = (names, bool(re.search(r"export\s+default", src)))
    return cache[path]

client_markers = re.compile(r"\b(useState|useEffect|useRef|useTransition|useActionState|useFormStatus|usePathname|useRouter|useCallback|useMemo)\b|onClick=|onChange=|onSubmit=")
allowed_route = {"GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS", "dynamic", "revalidate", "dynamicParams", "fetchCache", "runtime", "preferredRegion", "maxDuration", "generateStaticParams"}
allowed_page = {"default", "metadata", "generateMetadata", "viewport", "generateViewport", "revalidate", "dynamic", "dynamicParams", "generateStaticParams", "fetchCache", "runtime", "preferredRegion", "maxDuration"}

for p in files:
    rel = os.path.relpath(p, ROOT)
    src = open(p, encoding="utf-8").read()
    head = src.lstrip()[:30]
    is_client = head.startswith(('"use client"', "'use client'"))
    is_srv = head.startswith('"use server"')
    for m in re.finditer(r"import\s+(type\s+)?([^;]*?)\s+from\s+[\"']([^\"']+)[\"']", src, re.S):
        clause, spec = m.group(2), m.group(3)
        if not spec.startswith("@/"):
            continue
        t = resolve(spec)
        if not t:
            problems.append(f"{rel}: unresolved import {spec}")
            continue
        names, has_default = exports(t)
        c = clause.strip()
        mm = re.match(r"^([A-Za-z0-9_$]+)\s*(?:,\s*\{(.*)\})?$", c, re.S)
        dp = npart = None
        if mm:
            dp, npart = mm.group(1), mm.group(2)
        elif c.startswith("{"):
            npart = c[1:c.rfind("}")]
        if dp and not has_default:
            problems.append(f"{rel}: {spec} has no default export")
        if npart:
            for n in npart.split(","):
                n = re.sub(r"^type\s+", "", n.strip()).split(" as ")[0].strip()
                if n and n not in names:
                    problems.append(f"{rel}: {spec} does not export '{n}'")
    if not is_client and p.endswith(".tsx") and client_markers.search(src):
        problems.append(f"{rel}: uses client-only API without 'use client'")
    if is_srv:
        for m in re.finditer(r"^export\s+(?!async\s+function|type\s|interface\s)([a-z]+)\s+([A-Za-z0-9_]+)", src, re.M):
            problems.append(f"{rel}: 'use server' file exports non-async: {m.group(0)}")
    b = os.path.basename(p)
    if b.startswith("route."):
        for m in re.finditer(r"^export\s+(?:async\s+)?(?:function|const)\s+([A-Za-z0-9_]+)", src, re.M):
            if m.group(1) not in allowed_route:
                problems.append(f"{rel}: invalid route export {m.group(1)}")
    if b in ("page.tsx", "layout.tsx", "not-found.tsx", "error.tsx"):
        for m in re.finditer(r"^export\s+(?:async\s+)?(?:function|const)\s+([A-Za-z0-9_]+)", src, re.M):
            if m.group(1) not in allowed_page:
                problems.append(f"{rel}: unusual {b} export {m.group(1)}")

print(f"[TS/TSX] {len(files)} ফাইল স্ক্যান করা হয়েছে")

# ---------- SQL ----------
sqls = sorted(glob.glob(os.path.join(ROOT, "supabase", "migrations", "*.sql")))
codes = [re.sub(r"--[^\n]*", "", open(f, encoding="utf-8").read()) for f in sqls]
created, rls, defs = {}, set(), {}
for i, s in enumerate(codes):
    if s.count("$$") % 2:
        problems.append(f"{os.path.basename(sqls[i])}: odd number of $$")
    t = re.sub(r"\$\$.*?\$\$", "", s, flags=re.S)
    t = re.sub(r"'(?:''|[^'])*'", "''", t)
    if t.count("(") != t.count(")"):
        problems.append(f"{os.path.basename(sqls[i])}: unbalanced parentheses")
    for m in re.finditer(r"create\s+table\s+public\.([a-z_]+)", s):
        created.setdefault(m.group(1), i)
    for m in re.finditer(r"alter\s+table\s+public\.([a-z_]+)\s+enable\s+row\s+level\s+security", s):
        rls.add(m.group(1))
    for m in re.finditer(r"create\s+(?:or\s+replace\s+)?function\s+public\.([a-z_0-9]+)", s):
        defs.setdefault(m.group(1), (i, m.start()))
missing_rls = sorted(set(created) - rls)
for t in missing_rls:
    problems.append(f"SQL: table public.{t} has no 'enable row level security'")
for i, s in enumerate(codes):
    for m in re.finditer(r"public\.([a-z_0-9]+)\(", s):
        n = m.group(1)
        if n not in defs:
            problems.append(f"{os.path.basename(sqls[i])}: public.{n}() is never defined")
            continue
        di, dp = defs[n]
        is_definition = s[max(0, m.start() - 9):m.start()].strip().endswith("function")
        if not is_definition and (di > i or (di == i and dp > m.start())):
            problems.append(f"{os.path.basename(sqls[i])}: public.{n}() used before it is defined")
print(f"[SQL] {len(sqls)} মাইগ্রেশন, {len(created)}টি টেবিল, RLS চালু {len(rls & set(created))}টিতে")

print(f"\nসমস্যা: {len(problems)}")
for p in sorted(set(problems)):
    print(" -", p)
sys.exit(1 if problems else 0)
