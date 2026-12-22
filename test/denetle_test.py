"""Veri denetimi gerçekten durduruyor mu? python3 test/denetle_test.py"""
import json, shutil, sys, tempfile, unittest
from pathlib import Path
KOK = Path(__file__).resolve().parent.parent; sys.path.insert(0, str(KOK / 'araclar'))
import denetle, surum

class Denetim(unittest.TestCase):
    def setUp(s):
        g = tempfile.TemporaryDirectory(); s.addCleanup(g.cleanup); s.k = Path(g.name); (s.k / 'araclar').mkdir()
        for d in ('araclar/yerler.txt', 'araclar/ek.json', 'araclar/silinen.txt', 'index.html', *surum.DOSYA): (s.k / d).parent.mkdir(parents=True, exist_ok=True); shutil.copy(KOK / d, s.k / d)
    def degis(s, d, a, b):
        p = s.k / d; m = p.read_text(encoding='utf-8'); s.assertIn(a, m); p.write_text(m.replace(a, b, 1), encoding='utf-8')
    def satir(s, ad): return next(q for q in (s.k / 'araclar/yerler.txt').read_text(encoding='utf-8').splitlines() if q.startswith(ad + '|'))
    def test_depo_temiz(s): s.assertEqual(denetle.veri(s.k), [])
    def test_kaynaksiz_yer(s):
        q = s.satir('m1'); s.degis('araclar/yerler.txt', q, q.rsplit('|', 1)[0] + '|'); s.assertIn('m1: kaynak yok', denetle.veri(s.k)[0])
    def test_uydurma_kaynak(s):
        q = s.satir('m1'); s.degis('araclar/yerler.txt', q, q.rsplit('|', 1)[0] + '|duydum'); s.assertIn('bilinmeyen kaynak', denetle.veri(s.k)[0])
    def test_kaynaksiz_cephe(s):
        p = s.k / 'araclar/ek.json'; e = json.loads(p.read_text(encoding='utf-8')); e['cephe'][0].pop(); p.write_text(json.dumps(e)); s.assertIn('cephe', denetle.veri(s.k)[0])
    def test_dusen_yer(s):
        s.degis('araclar/yerler.txt', s.satir('tas-kafe') + '\n', ''); s.assertIn('tas-kafe yayındaydı', denetle.veri(s.k)[0])
        with open(s.k / 'araclar/silinen.txt', 'a', encoding='utf-8') as f: f.write('tas-kafe|2026-12-22|deneme\n')
        s.assertEqual(denetle.veri(s.k), [])
    def test_uretilmemis_veri(s):
        s.assertEqual(denetle.uretim(s.k), []); s.degis('araclar/yerler.txt', '|M1 Blok|', '|M1 Bloğu|'); s.assertIn('m1', denetle.uretim(s.k)[0])
    def test_eski_surum(s):
        s.assertEqual(surum.denetle(s.k), []); s.degis('stil.css', '{', '{ '); s.assertTrue(surum.denetle(s.k))

if __name__ == '__main__': unittest.main()
