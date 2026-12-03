"""Local synthetic fixture for the browser-to-real-Python integration harness."""
import json
import re
from datetime import datetime, timedelta
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from test_batchreport import report, html_report
from param_manager.desktop_batch import DesktopBatch
from param_manager import desktop_ipc
from param_manager import collate, workdirs, refdata, commonality
import openpyxl


if sys.argv[1] == 'init':
    root = Path(sys.argv[2])
    source = root / 'equipment'
    source.mkdir()
    for i in range(205):
        start = datetime(2026, 9, 1) + timedelta(hours=i)
        status = '<script>window.injected=true</script>' if i == 0 else 'Aborted.' if i % 17 == 0 else 'Pass'
        rep = report('BatchReport_%03d.htm' % i, statuses=(status,), count=1,
                     start=start.strftime('%d-%b-%y %I:%M:%S %p'),
                     end=(start+timedelta(minutes=10)).strftime('%d-%b-%y %I:%M:%S %p'), seconds='00:10:00')
        # Lot 단위 화면용: 3장마다 Lot 하나(AAA, AAB …), 한 장에 웨이퍼 하나씩 나눠 스캔.
        n = i // 3
        rep['wafers'][0].update({'Lot': ''.join(chr(65 + (n // 26 ** k) % 26) for k in (2, 1, 0)), 'Wafer ID': str(i % 3 + 1)})
        (source / rep['file_name']).write_text(html_report(rep), encoding='utf-8')
    cfg = {'local_dir': str(root/'local'), 'wph_report_paths': {'AOI-01':str(source),'AOI-02':str(root/'offline-02'),'AOI-03':str(root/'offline-03')},
           'batch_last': {'targets':[{'machine':'AOI-01','query':'','start':'','end':''}],
                          # M07 was retired; older saved settings must still start (A1).
                          'options':{'valid_wafers':1,'metrics':['M01','M02','M03','M07','M10']}}}
    shared=root/'shared';shared.mkdir();cfg['save_dir']=str(shared)
    machines=[f'AOI-{i:02}' for i in range(1,21)]
    records=[dict(PI='PI2',Recipe='R1',Zone='Surface',Alg='GlobalRTP',Parameter=f'Min Defect Bright {i}',
        **{'비고':''},**{m:str(i+(j%3)) for j,m in enumerate(machines)}) for i in range(2000)]
    collate.write_collation(workdirs.collate_path(str(shared),'20260921_010101'),
        {'PI2':collate.CollateRecipe(recipe='PI2',records=records)},machines)
    # A confirmed form + editable candidate for PI2 (one LINEAR variant) for 양식 만들기.
    from param_manager import formbuilder
    st='20260920_010101_000001'
    run=workdirs.form_run_dir(str(shared),'PI2',st)
    openpyxl.Workbook().save(workdirs.form_final_path(run,'PI2','AOI-01',st))
    def pv(variant,param,key,raw,transform='RAW'):
        return dict(layer='PI2',recipe='PI2',mag=variant,zone='Surface',alg='GlobalRTP',param=param,values={},unit='',
                    raws={'양식':raw},use=True,extract={'src_file':'OpticPreset.ini','section':'Scan2d','key':key,'transform':transform,'source_path':''})
    formbuilder.build_initial_workbook([pv('R1','Min Defect Bright 0','K0','5'),pv('R1','Min Defect Bright 1','K1','6'),
        pv('R1-x20','Width','W','3.5','LINEAR')],workdirs.form_original_path(workdirs.related_dir(run),'PI2','AOI-01',st),level='PI2',source='fixture')
    # Fake equipment tree for 값 업데이트 (the collector's job_root_override test hook).
    from test_ini_parser import _mk_recipe
    _mk_recipe(root/'equip'/'AOI-01'/'Job'/'R_TB500_PI2 - Enhanced'/'6324'/'Recipes'/'R1')
    (root/'equip'/'AOI-01'/'Job'/'Other job').mkdir(parents=True)
    # Color·Gray 매칭: a Lot folder with two small wafers (real JPEGs, no Pillow).
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from colorgray_fixture import make_wafer
    make_wafer(root/'cglot'/'Slot01','W01');make_wafer(root/'cglot'/'Slot02','W02')
    # v14 Defect 분석: 레시피 폴더(RCP/SETUP1/LOT_A/W01 = Slot) — Color·Gray wafer + Surface.flt(Defect 2개: C1 · C2 자리)
    import struct
    slot = make_wafer(root/'defect'/'RCP'/'SETUP1'/'LOT_A', 'W01')
    flt = bytearray(152 * 2)
    for i, (x, y, c) in enumerate([(1100.0, 200.0, 45.0), (90000.0, 90000.0, 30.0)]):
        o = i * 152
        struct.pack_into('<dd', flt, o + 8, x, y)
        struct.pack_into('<ii', flt, o + 40, i, i)
        struct.pack_into('<B', flt, o + 62, 1)
        struct.pack_into('<ddddd', flt, o + 64, 6.0, 4.0, 20.0, 3.0, 5.0)
        struct.pack_into('<d', flt, o + 136, c)
    (slot/'Surface.flt').write_bytes(bytes(flt))
    path=refdata.ip_path(str(shared));refdata.create_blank_ip(path)
    wb=openpyxl.load_workbook(path);wb.active.append(['AOI-01','10.0.0.1','Camtek']);wb.save(path);wb.close()
    special=refdata.special_path(str(shared));refdata.create_blank_special(special)
    wb=openpyxl.load_workbook(special);wb.active.append(['2026-09-01','AOI-01','L1','S','PI','점검','진행','','메모']);wb.save(special);wb.close()
    run = workdirs.commonality_run_dir(str(root/'local/Commonality'), 'AOI-01', 'sample')
    cmfile = workdirs.commonality_result_path(run, 'R', 'AOI-01', 'sample')
    cmrecords = [dict(PI='R', Recipe='V', Zone='Z', Alg='A', Parameter=f'P{i}',
                      L1='1', L2='2', L3='1') for i in range(25)]
    commonality.write_lot_result(cmfile, 'R', 'AOI-01',
        collate.CollateRecipe(recipe='R', records=cmrecords), ['L1', 'L2', 'L3'],
        fail_labels=['L2'], low_labels=['L3'])
    # Fake Scanresult tree for a new Commonality run (read-only source).
    from test_commonality import _make_wafer
    for sm, wafers in (('HPG', ('CX01', 'CX02')), ('TVS', ('CX01',))):
        for w in wafers:
            _make_wafer(root/'eq', 'AOI-01', '2D@R2-DEVA-1_0855360PD-0A', '6321' if sm == 'HPG' else '6322', sm, w)
    cfg['commonality_roots'] = {'AOI-01': str(root/'eq')}
    # An old-format Lot plan (fail여부 / 생성일자 columns) for the import button.
    plan_wb = openpyxl.Workbook(); plan_ws = plan_wb.active; plan_ws.title = 'Lot목록'
    plan_ws.append(['디바이스명', '공정번호', 'S/M', 'AOI호기', 'fail여부', '생성일자'])
    plan_ws.append(['DEVA-1', '6321', 'HPG', 'AOI-01', 'Y', '2026-08-01'])
    plan_ws.append(['DEVA-1', '6322', 'TVS', 'AOI-01', '', ''])
    plan_ws.append(['DEVB', '7000', 'X', 'AOI-21', '', ''])
    plan_wb.save(root/'old_plan.xlsx')
    (root/'config.json').write_text(json.dumps(cfg), encoding='utf-8')
    # v13: a newer source zip published to the OneDrive program folder (start-up update pop-up).
    # GitHub is switched off in the fixture session, so the OneDrive backup route is used.
    import shutil, zipfile
    from param_manager import desktop_appupdate, deploy
    repo = Path(__file__).resolve().parents[1]
    src = root/'pkg'/'Para-14.9.0'
    for rel in deploy.files(repo):
        (src/rel).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(repo/rel, src/rel)
    init = src/'param_manager'/'__init__.py'
    init.write_text(re.sub(r'^__version__ = "[^"]+"', '__version__ = "14.9.0"', init.read_text(encoding='utf-8'), flags=re.M), encoding='utf-8')
    with zipfile.ZipFile(root/'pkg'/'v14.9.0.zip', 'w') as z:
        for f in src.rglob('*'):
            if f.is_file(): z.write(f, f.relative_to(root/'pkg').as_posix())
    desktop_appupdate.DesktopAppUpdate(root/'config.json').publish({'path': str(root/'pkg'/'v14.9.0.zip'), 'notes': '테스트 게시'})
else:
    original = desktop_ipc.Session
    class FixtureSession(original):
        def __init__(self, output):
            super().__init__(output)
            config = Path(sys.argv[2])/'config.json'
            self.batch = DesktopBatch(config)
            self.commonality.batch.config_path = config
            for adapter in (self.recipe, self.documents, self.form, self.cmsurvey,
                            self.history, self.config, self.opener, self.update, self.cmrun, self.appupdate):
                adapter.config_path = config
            self.cmrun.survey.config_path = config
            self.cmrun.form.config_path = config
            self.update.job_root_override = lambda m: Path(sys.argv[2])/'equip'/m/'Job'
            self.formnew.config_path = config
            self.formnew.collector.job_root_override = self.update.job_root_override
            self.pwatch.config_path = config
            self.pwatch.job_root_override = self.update.job_root_override
            self.pwatch.sleep = lambda _s: None
            self.cmwatch.config_path = config
            self.cmwatch.form.config_path = config
            self.kla.config_path = config
            from param_manager.desktop_tb500 import DesktopTb500
            self.tb500 = DesktopTb500(config, batch=self.batch, kla=self.kla)   # v14.4.2 TB500 Review 조회
            self.appupdate.fetch_feed = lambda: (_ for _ in ()).throw(OSError('offline test'))   # no internet in tests
    desktop_ipc.Session = FixtureSession
    if sys.argv[1] == 'web':
        # v13: the real local web server (param_manager/webserver.py). Native dialogs are
        # answered with fixture paths; native calls are echoed on stdout for the harness.
        from param_manager import webserver

        class FixtureNatives(webserver.Natives):
            def call(self, command, args):
                result = super().call(command, args)
                print(json.dumps({'native': command, 'args': args}, ensure_ascii=False), flush=True)
                return result

            def pick_file(self, args):
                return str(Path(sys.argv[2])/'old_plan.xlsx')

            def pick_folder(self, args):
                # v14 Defect 분석: the harness writes the folder 'picked' in the Windows dialog (none = cancelled)
                f = Path(sys.argv[2])/'pick_folder.txt'
                return f.read_text(encoding='utf-8').strip() if f.exists() else None

            def pick_folders(self, args):
                # KLA Wafer Map: 줄마다 고른 폴더 하나(없음 = 취소)
                f = Path(sys.argv[2])/'pick_folders.txt'
                return [x for x in f.read_text(encoding='utf-8').splitlines() if x.strip()] or None if f.exists() else None

        server = webserver.WebServer(upload_dir=Path(sys.argv[2])/'local'/'Temp'/'upload',
                                     natives_factory=FixtureNatives).start()
        print(json.dumps({'url': server.url}), flush=True)
        webserver.run_engine(server, lambda: desktop_ipc)
    else:
        desktop_ipc.serve(sys.stdin.buffer, sys.stdout.buffer)
