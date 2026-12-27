import base64, io, os
from PIL import Image
l = [Image.open(f'shots/{n}.png').convert('RGB') for n in ('pop', 'dut2', 'dut3', 'ask1', 'ask2', 'paid1', 'paid2') if os.path.exists(f'shots/{n}.png')]
if l:
    w = 400; l = [i.resize((w, i.height * w // i.width)) for i in l]; o = Image.new('RGB', (w * len(l), l[0].height))
    for k, i in enumerate(l): o.paste(i, (k * w, 0))
    b = io.BytesIO(); o.save(b, 'JPEG', quality=70); t = base64.b64encode(b.getvalue()).decode()
    for k in range(0, len(t), 4000): print('IMG:' + t[k:k + 4000])
