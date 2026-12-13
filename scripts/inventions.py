"""Create a fixed historical comparison edition from OECD SDMX without a key."""
import csv, io, json, sys, datetime, gzip
from pathlib import Path
from urllib.request import Request, urlopen
ROOT=Path(__file__).resolve().parents[1]
BASE='https://sdmx.oecd.org/public/rest/data/OECD.STI.PIE,DSD_PATENTS@DF_PATENTS_{},1.0/.....CAN.....?format=csvfilewithlabels'
names={'US50.GR':'US grants','6F0.GR':'European grants','9P50_1.AP':'International applications (PCT)','9P50_2.PF':'Triadic patent families','9P50_3.PF':'IP5 patent families','US50.AP':'US applications','6F0.AP':'European applications'}
ARCHIVE=ROOT/'data/oecd'
DATASETS=('WIPO','OECDSPECIFIC')
DATES={'PF':'PRIORITY','GR':'GRANT','AP':'APPLICATION'}


def selected_rows(src):
    for row in csv.DictReader(io.StringIO(src.decode('utf-8-sig'))):
        if row['PATENT_AUTHORITIES']+'.'+row['MEASURE'] not in names:continue
        if row['REF_AREA']!='CAN' or row['AGENT_ROLE']!='INVENTOR':continue
        if row['DATE_TYPE']!=DATES[row['MEASURE']]:continue
        if row['OBS_STATUS']!='A' or row['UNIT_MULT']!='0' or not row['OBS_VALUE']:continue
        yield row


def snapshot(src):
    """Keep only the Canadian inventor series and columns needed for this view."""
    buf=io.StringIO()
    keys=['PATENT_AUTHORITIES','MEASURE','DATE_TYPE','REF_AREA','AGENT_ROLE','OBS_STATUS',
          'UNIT_MULT','TIME_PERIOD','OBS_VALUE','WIPO','World Intellectual Property Organization domains',
          'OECD_TECHNOLOGY_PATENT','Selected OECD technology domains']
    out=csv.DictWriter(buf,fieldnames=keys,extrasaction='ignore',lineterminator='\n')
    out.writeheader()
    out.writerows(selected_rows(src))
    return gzip.compress(buf.getvalue().encode(),mtime=0)


def build(folder=ARCHIVE, refresh=False):
    output={'fields':{},'series':{},'sources':[],'edition':datetime.date.today().isoformat()}
    archives={}
    if folder and (Path(folder)/'edition.txt').exists() and not refresh:
        output['edition']=datetime.date.fromisoformat((Path(folder)/'edition.txt').read_text().strip()).isoformat()
    for dataset in DATASETS:
        url=BASE.format(dataset)
        output['sources'].append(url)
        if refresh:
            request=Request(url,headers={'User-Agent':'CoolCode Patent Attic (https://coolcode.ca/patentattic/)','Accept':'text/csv'})
            with urlopen(request,timeout=160) as response:
                src=response.read()
            archives[dataset]=snapshot(src)
        else:
            raw=Path(folder)/(dataset+'.raw')
            src=raw.read_bytes() if raw.exists() else gzip.decompress((Path(folder)/(dataset+'.csv.gz')).read_bytes())
        for row in selected_rows(src):
            k=row['PATENT_AUTHORITIES']+'.'+row['MEASURE']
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
    if refresh:
        # Replace the edition only after both responses have passed the shape checks.
        for dataset, archive in archives.items():
            (ARCHIVE/(dataset+'.csv.gz')).write_bytes(archive)
        (ARCHIVE/'edition.txt').write_text(output['edition']+'\n')
    return output


if __name__=='__main__':
    arg=sys.argv[1] if len(sys.argv)>1 else None
    data=build(ARCHIVE if arg in (None,'--refresh') else Path(arg),refresh=arg=='--refresh')
    (ROOT/'web/inventions.json').write_text(json.dumps(data,sort_keys=True,ensure_ascii=False,separators=(',',':'))+'\n')
    print(len(data['fields']),[(k,min(v['years']),max(v['years'])) for k,v in data['series'].items()])
