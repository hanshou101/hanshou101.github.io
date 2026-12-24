"""总验收：全部检查分批并行跑，只报没过的和汇总。用法：npm run verify"""
import subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
HERE=Path(__file__).parent; T=['test_matrix','test_works','test_tables','test_years','test_ruler','test_reader','test_night','test_lines','test_summit','shots','weigh']
def run(n):
    t=time.time(); r=subprocess.run([sys.executable,str(HERE/f'{n}.py')],capture_output=True,text=True,timeout=120); o=r.stdout.strip().splitlines(); bad=[l for l in o if '✗' in l or '未捕获' in l or 'error' in l and '异常' not in l]
    return n,r.returncode,o,bad+([r.stderr.strip()[-600:]] if r.returncode else []),time.time()-t
with ThreadPoolExecutor(4) as e: R=list(e.map(run,T))
fail=0
for n,c,o,bad,t in R:
    ok=not bad and c==0; fail+=not ok; print('✓' if ok else '✗',f'{n:12s}',f'{sum(l.count("✓") for l in o):3d} 项通过' if n not in('shots','weigh') else '',f'{t:.0f} 秒'); [print('    ',b[:300]) for b in bad]
    if n=='weigh': [print('    ',l) for l in o]
print('总验收',f'{fail} 套没过' if fail else '全部通过'); sys.exit(bool(fail))
