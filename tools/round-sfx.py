"""A short celebration jingle for the end of a Toybox round, made with ACE-Step 1.5 turbo on the local ComfyUI.
Run: python3 round-sfx.py [seed ...]   -> out-sfx/yay-s<seed>.flac ; then pick one and encode it to
../shared/sounds/yay.mp3 (ffmpeg, first ~5 s with a fade)."""
import json, sys, time, shutil, urllib.request, pathlib
COMFY = 'http://127.0.0.1:8188'
COMFY_OUT = pathlib.Path('/Volumes/Samsung 990 PRO/Claude/studio-m5/ComfyUI/output')
OUT = pathlib.Path(__file__).parent / 'out-sfx'
TAGS = ("short cheerful kids cartoon victory fanfare, celebration jingle, glockenspiel, xylophone, bright brass, "
        "sparkle chimes, happy, magical, game level complete, instrumental")
LYR = '[Intro]\n[Instrumental]\n\n[Outro]\n[Instrumental]'


def graph(seed, secs=8):
    return {
        '1': {'class_type': 'CheckpointLoaderSimple', 'inputs': {'ckpt_name': 'ace_step_1.5_turbo_aio.safetensors'}},
        '2': {'class_type': 'ModelSamplingAuraFlow', 'inputs': {'model': ['1', 0], 'shift': 3}},
        '3': {'class_type': 'TextEncodeAceStepAudio1.5', 'inputs': {
            'clip': ['1', 1], 'tags': TAGS, 'lyrics': LYR, 'seed': seed, 'bpm': 120, 'duration': secs,
            'timesignature': '4', 'language': 'en', 'keyscale': 'C major', 'generate_audio_codes': True,
            'cfg_scale': 2.0, 'temperature': 0.85, 'top_p': 0.9, 'top_k': 0, 'min_p': 0.0}},
        '4': {'class_type': 'ConditioningZeroOut', 'inputs': {'conditioning': ['3', 0]}},
        '5': {'class_type': 'EmptyAceStep1.5LatentAudio', 'inputs': {'seconds': secs, 'batch_size': 1}},
        '6': {'class_type': 'KSampler', 'inputs': {'model': ['2', 0], 'positive': ['3', 0], 'negative': ['4', 0], 'latent_image': ['5', 0],
                                                  'seed': seed, 'steps': 8, 'cfg': 1.0, 'sampler_name': 'euler', 'scheduler': 'simple', 'denoise': 1.0}},
        '7': {'class_type': 'VAEDecodeAudio', 'inputs': {'samples': ['6', 0], 'vae': ['1', 2]}},
        '8': {'class_type': 'SaveAudio', 'inputs': {'audio': ['7', 0], 'filename_prefix': f'toybox/yay-s{seed}'}},
    }


def post(body):
    r = urllib.request.Request(COMFY + '/prompt', json.dumps(body).encode(), {'Content-Type': 'application/json'})
    return json.load(urllib.request.urlopen(r))['prompt_id']


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    seeds = [int(s) for s in sys.argv[1:]] or [7, 21, 42]
    pids = {s: post({'prompt': graph(s)}) for s in seeds}
    while pids:
        for s, pid in list(pids.items()):
            h = json.load(urllib.request.urlopen(f'{COMFY}/history/{pid}'))
            if pid in h:
                outs = h[pid]['outputs'].get('8', {}).get('audio', [])
                if outs:
                    a = outs[0]; dst = OUT / f'yay-s{s}.flac'
                    shutil.copy(COMFY_OUT / a.get('subfolder', '') / a['filename'], dst); print(dst.name, flush=True); del pids[s]
                elif h[pid].get('status', {}).get('status_str') == 'error':
                    print('error', s); del pids[s]
        time.sleep(3)
