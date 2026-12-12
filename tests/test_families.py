import unittest
from scripts.families import compare, candidates


def sample(country, number, day):
    return f"""<ops:family-member><publication-reference>
      <document-id document-id-type="docdb"><country>{country}</country>
      <doc-number>{number}</doc-number><kind>A1</kind><date>{day}</date></document-id>
      </publication-reference></ops:family-member>"""


class Families(unittest.TestCase):
    def test_reference_and_earliest_foreign_dates_only(self):
        data = ('<ops:world-patent-data xmlns:ops="urn:test" xmlns="urn:epo">' +
                sample("CA","3020000","20200102") + sample("EP","2000","20210304") +
                sample("EP","1000","20200101") + sample("WO","999","20200103") +
                sample("US","111","00000000") + '</ops:world-patent-data>').encode()
        self.assertEqual(compare(data,"3020000"),("2020-01-02",[(-1,"EP1000A1"),(1,"WO999A1")]))
        with self.assertRaises(ValueError):
            compare(data,"3020001")

    def test_rotation_and_existing_matches(self):
        rows=[[str(3100000+i),"Title","Applicant",ipc,"",i] for i,ipc in enumerate(("A01","A02","B01","C01","A04"))]
        self.assertEqual([r[5] for r in candidates(rows,{"3100001":{}})], [0,2,3,4])
