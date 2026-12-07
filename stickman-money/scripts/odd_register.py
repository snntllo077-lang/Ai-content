"""python3 scripts/odd_register.py 03  -> adds Odd03 composition to src/Root.tsx"""
import sys, os
n = sys.argv[1]; p = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src/Root.tsx'); s = open(p).read()
if f"Odd{n}" not in s:
    s = s.replace("import { Composition } from 'remotion';", f"import {{ Composition }} from 'remotion';\nimport {{ V{n}, V{n}_FRAMES }} from './odd/v{n}';")
    s = s.replace('    <Composition id="RigTest"', f'    <Composition id="Odd{n}" component={{V{n}}} durationInFrames={{V{n}_FRAMES}} fps={{30}} width={{1080}} height={{1920}} />\n    <Composition id="RigTest"')
    open(p, 'w').write(s)
