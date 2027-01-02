"""One render at a time: python gpu.py <command...>
Waits for the shared lock, looks whether another program uses the graphics card, runs the command below normal priority with its
temporary files in tmp/, and always gives the lock back."""
import os, subprocess, sys, time
ROOT = os.path.dirname(os.path.abspath(__file__)); LOCK = os.environ.get('RAY_LOCK', ROOT + '/gpu.lock')

def busy():
    use = []
    for _ in range(4):
        use.append(int(subprocess.run(['nvidia-smi', '--query-gpu=utilization.gpu', '--format=csv,noheader,nounits'], capture_output=True, text=True).stdout.split()[0])); time.sleep(0.4)
    return sorted(use)[1]

def run(command, log=None):
    env = {**os.environ, 'TEMP': ROOT + '/tmp', 'TMP': ROOT + '/tmp', 'TMPDIR': ROOT + '/tmp'}
    started = time.time(); held = False
    try:
        while True:
            try: os.mkdir(LOCK); held = True
            except FileExistsError:
                if time.time() - started > 5400: raise SystemExit('The card stayed locked for 90 minutes: ' + LOCK)
                time.sleep(3); continue
            use = busy()
            if use <= 30: break
            os.rmdir(LOCK); held = False; print(f'card in use by another program ({use} percent), waiting', flush=True); time.sleep(90)
        waited = time.time() - started
        if waited > 5: print(f'waited {waited:.0f} s for the card', flush=True)
        return subprocess.run(command, env=env, creationflags=getattr(subprocess, 'BELOW_NORMAL_PRIORITY_CLASS', 0), stdout=log, stderr=subprocess.STDOUT if log else None).returncode
    finally:
        if held:
            try: os.rmdir(LOCK)
            except OSError: pass

if __name__ == '__main__': sys.exit(run(sys.argv[1:]))
