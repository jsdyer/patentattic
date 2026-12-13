import json
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from scripts.inventions import ARCHIVE, ROOT, DATASETS, build


class HistoricalEdition(unittest.TestCase):
    def test_rebuild_all_series_offline(self):
        with patch('scripts.inventions.urlopen', side_effect=AssertionError('unexpected download')):
            self.assertEqual(build(), json.loads((ROOT/'web/inventions.json').read_text()))

    def test_refresh_failure_preserves_edition(self):
        files = [ARCHIVE/(dataset+'.csv.gz') for dataset in DATASETS] + [ARCHIVE/'edition.txt']
        frozen = [p.read_bytes() for p in files]
        with patch('scripts.inventions.urlopen', side_effect=HTTPError('https://sdmx.oecd.org/',403,'Forbidden',{},None)):
            with self.assertRaises(HTTPError):
                build(refresh=True)
        self.assertEqual(frozen, [p.read_bytes() for p in files])
