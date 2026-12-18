declare module 'qrcode' {
 const QR:{toCanvas:(target:HTMLCanvasElement,text:string,options:{width:number,margin:number})=>Promise<void>}
 export default QR
}
