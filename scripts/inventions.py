"""Create a fixed historical comparison edition from OECD SDMX without a key."""
import csv, io, json, sys, datetime
from pathlib import Path
from urllib.request import urlopen
ROOT=Path(__file__).resolve().parents[1]
BASE='https://sdmx.oecd.org/public/rest/data/OECD.STI.PIE,DSD_PATENTS@DF_PATENTS_{},1.0/.....CAN.....?format=csvfilewithlabels'
names={'US50.GR':'US grants','6F0.GR':'European grants','9P50_1.AP':'International applications (PCT)','9P50_2.PF':'Triadic patent families','9P50_3.PF':'IP5 patent families','US50.AP':'US applications','6F0.AP':'European applications'}
def build(folder=None):
    output={'fields':{},'series':{},'sources':[],'edition':datetime.date.today().isoformat()}
    for dataset in ('WIPO','OECDSPECIFIC'):
        url=BASE.format(dataset)
        output['sources'].append(url)
        src=(Path(folder)/(dataset+'.raw')).read_bytes() if folder else urlopen(url,timeout=160).read()
        for row in csv.DictReader(io.StringIO(src.decode('utf-8-sig'))):
            k=row['PATENT_AUTHORITIES']+'.'+row['MEASURE']
            if k not in names or row['REF_AREA']!='CAN' or row['AGENT_ROLE']!='INVENTOR':continue
            if row['DATE_TYPE']!={'PF':'PRIORITY','GR':'GRANT','AP':'APPLICATION'}[row['MEASURE']]:continue
            if row['OBS_STATUS']!='A' or row['UNIT_MULT']!='0' or not row['OBS_VALUE']:continue
            field,title=('WIPO','World Intellectual Property Organization domains') if dataset=='WIPO' else ('OECD_TECHNOLOGY_PATENT','Selected OECD technology domains')
            tag=row[field]
            if tag=='TOTAL_EST' or (dataset!='WIPO' and tag in ('_T','MEDICAL','PHARMA','BIOTECH')):continue
            key=tag if dataset=='WIPO' else 'o'+tag
            output['fields'][key]=row[title]
            year=row['TIME_PERIOD']
            dest=output['series'].setdefault(k,{'name':names[k],'years':{}})['years'].setdefault(year,{})
            if key in dest:raise ValueError('Duplicate year and field')
            dest[key]=round(float(row['OBS_VALUE']),4)
    assert set(output['series'])==set(names)
    for d in output['series'].values():
        # An OECD-only nowcast year has no matching WIPO denominator.
        d['years']={k:v for k,v in d['years'].items() if '_T' in v}
        assert len(d['years'])>=23 and all(len([k for k in row if k.startswith('WIPO')])==35 and row['_T']>=0 for row in d['years'].values())
    return output
if __name__=='__main__':
    data=build(sys.argv[1] if len(sys.argv)>1 else None)
    (ROOT/'web/inventions.json').write_text(json.dumps(data,sort_keys=True,ensure_ascii=False,separators=(',',':'))+'\n')
    print(len(data['fields']),[(k,min(v['years']),max(v['years'])) for k,v in data['series'].items()])
