import {PopWin,PhotoView} from '../KlaPhotoWin';

/* Wafer Stack 사진 새 창 = 앱 KLA, Camtek 공통 창(PopWin + PhotoView, 원래 창 옆, 막히면 화면 오른쪽 칸). 무엇을 보일지 = view.ts(pwShow).
   앱 = WaferStack.tsx, Status 파일 = status.tsx 가 그림. */
export type Pw={n:number;k:number;nChk:number;focus:number;go:(k:number)=>void;check:()=>void;close:()=>void;
  item:{key:string;b:string;t:string;name:string;path:string;ref:string;checked:boolean;why?:string;load:()=>Promise<string|null>}};
export function WsPhoto({pw}:{pw:Pw}){
  return <PopWin name="ws_photo" title="Defect 사진, Wafer Stack" size={[1320,940]} bodyCls="klm-pwdoc" rootCls="klm-pwroot" float="klm-pwfloat" focus={pw.focus} onClose={pw.close}>
    {win=><PhotoView n={pw.n} k={pw.k} item={{...pw.item,head:<><b>{pw.item.b}</b> {pw.item.t}</>}} win={win} nChk={pw.nChk} go={pw.go} onClose={pw.close} onCheck={pw.check}/>}</PopWin>;
}
