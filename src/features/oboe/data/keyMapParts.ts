/** 운지 그림의 부품. 확정한 운지 그림(SVG)에서 뽑았다. tools/make_data.py 가 만든다 */
export const KEY_MAP_BODY = "<path d=\"M122 24Q150 16 178 24L190 756Q150 769 110 756Z\" fill=\"#e9dfc6\" stroke=\"#c9bc99\" stroke-width=\"1.8\"/><path d=\"M115.2 440L184.8 440L185 453L115 453Z\" fill=\"#dcdcd2\" stroke=\"#bdb08c\" stroke-width=\"1.5\"/><path d=\"M74 52L122 68\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\" stroke-dasharray=\"1 7\"/><path d=\"M74 116L120 132\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\" stroke-dasharray=\"1 7\"/><path d=\"M222 100L176 92\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M104 196L124 196\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M190 194L178 194\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M190 280L179 280\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M196 362L180 372\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M180 408L181 432\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M222 428L184 436\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M238 394L210 432\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M246 430L184 440\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M88 470L119 462\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M78 518L118 474\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M194 652L182 640\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M108 694L120 698\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M126 717L132 717\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M104 740L116 736\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M119.5 132L119.5 428\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"3.4\" stroke-linecap=\"round\"/><path d=\"M119.5 480L119.5 690\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"3.4\" stroke-linecap=\"round\"/><path d=\"M119.5 150L128 150\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M119.5 236L128 236\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M119.5 322L128 322\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M119.5 498L128 498\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M119.5 582L128 582\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M119.5 666L128 666\" fill=\"none\" stroke=\"#bdb08c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/>";

export type KeyMapState = 'on' | 'off' | 'half' | 'opt';

/** 그리는 차례대로 [키, 상태마다의 모습] */
export const KEY_MAP_KEYS: ReadonlyArray<readonly [string, Partial<Record<KeyMapState, string>>]> = [
[
"oct3",
{
"off": "<path d=\"M56 18C61 34.75 73 39.75 73 54.75A17 15.5 0 0 1 39 54.75C39 39.75 51 34.75 56 18Z\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>"
}
],
[
"oct1",
{
"off": "<path d=\"M56 82C61 98.75 73 103.75 73 118.75A17 15.5 0 0 1 39 118.75C39 103.75 51 98.75 56 82Z\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>",
"on": "<path d=\"M56 77C61 96.5 78 102.5 78 120.5A22 18.6 0 0 1 34 120.5C34 102.5 51 96.5 56 77Z\" fill=\"#0a8f98\" fill-opacity=\"0.2\"/><path d=\"M56 82C61 98.75 73 103.75 73 118.75A17 15.5 0 0 1 39 118.75C39 103.75 51 98.75 56 82Z\" fill=\"#0a8f98\" stroke=\"#066a72\" stroke-width=\"2.4\"/><path aria-label=\"8¹\" fill=\"#ffffff\" d=\"M51.97 120.27C54.8 120.27 56.7 118.63 56.7 116.5C56.7 114.58 55.64 113.44 54.33 112.74V112.65C55.24 111.98 56.13 110.82 56.13 109.44C56.13 107.19 54.54 105.69 52.05 105.69C49.6 105.69 47.81 107.14 47.81 109.42C47.81 110.9 48.59 111.96 49.67 112.74V112.84C48.36 113.52 47.26 114.7 47.26 116.5C47.26 118.71 49.26 120.27 51.97 120.27ZM52.85 111.96C51.38 111.37 50.28 110.73 50.28 109.42C50.28 108.28 51.04 107.65 51.99 107.65C53.17 107.65 53.85 108.47 53.85 109.61C53.85 110.44 53.53 111.26 52.85 111.96ZM52.03 118.29C50.72 118.29 49.67 117.47 49.67 116.2C49.67 115.14 50.21 114.2 50.97 113.58C52.79 114.36 54.1 114.95 54.1 116.41C54.1 117.62 53.23 118.29 52.03 118.29ZM61.17 111.79H63.26V103.38H61.61C60.92 103.87 60.39 104.14 59.29 104.31V105.58H61.17Z\"/>",
"opt": "<path d=\"M56 82C61 98.75 73 103.75 73 118.75A17 15.5 0 0 1 39 118.75C39 103.75 51 98.75 56 82Z\" fill=\"#cfe6e3\" stroke=\"#0a8f98\" stroke-width=\"2.2\" stroke-dasharray=\"4 3.4\"/><path aria-label=\"8¹\" fill=\"#066a72\" d=\"M51.97 120.27C54.8 120.27 56.7 118.63 56.7 116.5C56.7 114.58 55.64 113.44 54.33 112.74V112.65C55.24 111.98 56.13 110.82 56.13 109.44C56.13 107.19 54.54 105.69 52.05 105.69C49.6 105.69 47.81 107.14 47.81 109.42C47.81 110.9 48.59 111.96 49.67 112.74V112.84C48.36 113.52 47.26 114.7 47.26 116.5C47.26 118.71 49.26 120.27 51.97 120.27ZM52.85 111.96C51.38 111.37 50.28 110.73 50.28 109.42C50.28 108.28 51.04 107.65 51.99 107.65C53.17 107.65 53.85 108.47 53.85 109.61C53.85 110.44 53.53 111.26 52.85 111.96ZM52.03 118.29C50.72 118.29 49.67 117.47 49.67 116.2C49.67 115.14 50.21 114.2 50.97 113.58C52.79 114.36 54.1 114.95 54.1 116.41C54.1 117.62 53.23 118.29 52.03 118.29ZM61.17 111.79H63.26V103.38H61.61C60.92 103.87 60.39 104.14 59.29 104.31V105.58H61.17Z\"/>"
}
],
[
"oct2",
{
"off": "<ellipse cx=\"232\" cy=\"118\" rx=\"17\" ry=\"27\" transform=\"rotate(18 232 118)\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>",
"on": "<ellipse cx=\"232\" cy=\"118\" rx=\"22\" ry=\"32\" transform=\"rotate(18 232 118)\" fill=\"#0a8f98\" fill-opacity=\"0.2\"/><ellipse cx=\"232\" cy=\"118\" rx=\"17\" ry=\"27\" transform=\"rotate(18 232 118)\" fill=\"#0a8f98\" stroke=\"#066a72\" stroke-width=\"2.4\"/><path aria-label=\"8²\" fill=\"#ffffff\" d=\"M227.97 125.27C230.8 125.27 232.7 123.63 232.7 121.5C232.7 119.58 231.64 118.44 230.33 117.74V117.65C231.24 116.98 232.13 115.82 232.13 114.44C232.13 112.19 230.54 110.69 228.05 110.69C225.6 110.69 223.81 112.14 223.81 114.42C223.81 115.9 224.59 116.96 225.67 117.74V117.84C224.36 118.52 223.26 119.7 223.26 121.5C223.26 123.71 225.25 125.27 227.97 125.27ZM228.85 116.96C227.38 116.37 226.28 115.73 226.28 114.42C226.28 113.28 227.04 112.65 227.99 112.65C229.17 112.65 229.85 113.47 229.85 114.61C229.85 115.44 229.53 116.26 228.85 116.96ZM228.03 123.29C226.72 123.29 225.67 122.47 225.67 121.2C225.67 120.14 226.2 119.2 226.97 118.58C228.79 119.36 230.1 119.95 230.1 121.41C230.1 122.62 229.23 123.29 228.03 123.29ZM234.58 116.79H240.7V115.06H237.89C239.24 113.6 240.36 112.36 240.36 110.94C240.36 109.14 239.14 108.13 237.34 108.13C236.09 108.13 235.04 108.74 234.24 109.84L235.42 110.9C235.88 110.26 236.41 109.84 237.03 109.84C237.87 109.84 238.35 110.39 238.35 111.28C238.35 112.38 236.86 113.75 234.58 115.67Z\"/>"
}
],
[
"sp",
{
"off": "<ellipse cx=\"97\" cy=\"196\" rx=\"11\" ry=\"18\" transform=\"rotate(-8 97 196)\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>"
}
],
[
"tr2",
{
"off": "<ellipse cx=\"199\" cy=\"194\" rx=\"10\" ry=\"15\" transform=\"rotate(14 199 194)\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>"
}
],
[
"tr1",
{
"off": "<ellipse cx=\"199\" cy=\"280\" rx=\"10\" ry=\"15\" transform=\"rotate(14 199 280)\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>"
}
],
[
"gsL",
{
"off": "<ellipse cx=\"224\" cy=\"350\" rx=\"34\" ry=\"16\" transform=\"rotate(-16 224 350)\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>",
"on": "<ellipse cx=\"224\" cy=\"350\" rx=\"39\" ry=\"21\" transform=\"rotate(-16 224 350)\" fill=\"#0a8f98\" fill-opacity=\"0.2\"/><ellipse cx=\"224\" cy=\"350\" rx=\"34\" ry=\"16\" transform=\"rotate(-16 224 350)\" fill=\"#0a8f98\" stroke=\"#066a72\" stroke-width=\"2.4\"/><path aria-label=\"G♯\" fill=\"#ffffff\" d=\"M218.98 357.28C221.02 357.28 222.78 356.5 223.8 355.5V348.82H218.52V351.24H221.14V354.16C220.74 354.52 220 354.72 219.3 354.72C216.38 354.72 214.92 352.78 214.92 349.56C214.92 346.38 216.6 344.46 219.08 344.46C220.4 344.46 221.24 345 221.98 345.7L223.56 343.82C222.6 342.84 221.12 341.92 218.98 341.92C215.04 341.92 211.88 344.78 211.88 349.66C211.88 354.6 214.96 357.28 218.98 357.28ZM233.5 346.96 236.2 346.56V344.28L233.5 344.7V340.44H232.72V344.82L229.56 345.28V341.02H228.76V345.4L226.04 345.82V348.08L228.76 347.66V351.72L226.04 352.12V354.38L228.76 353.98V358.42H229.56V353.86L232.72 353.4V357.82H233.5V353.28L236.2 352.86V350.6L233.5 351ZM232.72 347.08V351.12L229.56 351.6V347.54Z\"/>"
}
],
[
"ebL",
{
"off": "<ellipse cx=\"193\" cy=\"400\" rx=\"16\" ry=\"19\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>",
"on": "<ellipse cx=\"193\" cy=\"400\" rx=\"21\" ry=\"24\" fill=\"#0a8f98\" fill-opacity=\"0.2\"/><ellipse cx=\"193\" cy=\"400\" rx=\"16\" ry=\"19\" fill=\"#0a8f98\" stroke=\"#066a72\" stroke-width=\"2.4\"/><path aria-label=\"E♭\" fill=\"#ffffff\" d=\"M185.09 406H192.99V403.89H187.6V400.53H192.01V398.42H187.6V395.51H192.8V393.4H185.09ZM201.61 400.32C201.61 399.06 200.59 398.08 199.11 398.08C197.55 398.08 196.22 399.05 195.44 400.44V391.91H194.76V407.16H194.91C197.26 404.44 201.61 403.76 201.61 400.32ZM199.23 400.66C199.23 402.96 197 404.15 195.44 405.97V401.32C196.27 399.93 197.26 399.23 198.04 399.23C198.74 399.23 199.23 399.62 199.23 400.66Z\"/>"
}
],
[
"fL",
{
"off": "<ellipse cx=\"224\" cy=\"412\" rx=\"12\" ry=\"20\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>",
"on": "<ellipse cx=\"224\" cy=\"412\" rx=\"17\" ry=\"25\" fill=\"#0a8f98\" fill-opacity=\"0.2\"/><ellipse cx=\"224\" cy=\"412\" rx=\"12\" ry=\"20\" fill=\"#0a8f98\" stroke=\"#066a72\" stroke-width=\"2.4\"/><path aria-label=\"F\" fill=\"#ffffff\" d=\"M220.57 418H223.09V412.9H227.56V410.79H223.09V407.51H228.33V405.4H220.57Z\"/>"
}
],
[
"lowB",
{
"off": "<ellipse cx=\"256\" cy=\"384\" rx=\"23\" ry=\"14\" transform=\"rotate(-22 256 384)\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>"
}
],
[
"lowBb",
{
"off": "<ellipse cx=\"264\" cy=\"420\" rx=\"23\" ry=\"14\" transform=\"rotate(-22 264 420)\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>"
}
],
[
"aTr",
{
"off": "<ellipse cx=\"78\" cy=\"478\" rx=\"15\" ry=\"24\" transform=\"rotate(18 78 478)\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>"
}
],
[
"gsR",
{
"off": "<ellipse cx=\"66\" cy=\"534\" rx=\"16\" ry=\"25\" transform=\"rotate(8 66 534)\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>",
"on": "<ellipse cx=\"66\" cy=\"534\" rx=\"21\" ry=\"30\" transform=\"rotate(8 66 534)\" fill=\"#0a8f98\" fill-opacity=\"0.2\"/><ellipse cx=\"66\" cy=\"534\" rx=\"16\" ry=\"25\" transform=\"rotate(8 66 534)\" fill=\"#0a8f98\" stroke=\"#066a72\" stroke-width=\"2.4\"/><path aria-label=\"G♯\" fill=\"#ffffff\" d=\"M61.48 540.25C63.32 540.25 64.9 539.55 65.82 538.65V532.64H61.07V534.82H63.43V537.44C63.07 537.77 62.4 537.95 61.77 537.95C59.14 537.95 57.83 536.2 57.83 533.3C57.83 530.44 59.34 528.71 61.57 528.71C62.76 528.71 63.52 529.2 64.18 529.83L65.6 528.14C64.74 527.26 63.41 526.43 61.48 526.43C57.94 526.43 55.09 529 55.09 533.39C55.09 537.84 57.86 540.25 61.48 540.25ZM74.55 530.96 76.98 530.6V528.55L74.55 528.93V525.1H73.85V529.04L71 529.45V525.62H70.28V529.56L67.84 529.94V531.97L70.28 531.59V535.25L67.84 535.61V537.64L70.28 537.28V541.28H71V537.17L73.85 536.76V540.74H74.55V536.65L76.98 536.27V534.24L74.55 534.6ZM73.85 531.07V534.71L71 535.14V531.49Z\"/>"
}
],
[
"tr3",
{
"off": "<rect x=\"131\" y=\"533\" width=\"38\" height=\"14\" rx=\"7\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>"
}
],
[
"fR",
{
"off": "<rect x=\"124\" y=\"616\" width=\"44\" height=\"16\" rx=\"8\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>",
"on": "<rect x=\"119\" y=\"611\" width=\"54\" height=\"26\" rx=\"13\" fill=\"#0a8f98\" fill-opacity=\"0.2\"/><rect x=\"124\" y=\"616\" width=\"44\" height=\"16\" rx=\"8\" fill=\"#0a8f98\" stroke=\"#066a72\" stroke-width=\"2.4\"/><rect x=\"87.27\" y=\"610.38\" width=\"25.45\" height=\"27.6\" rx=\"6\" fill=\"#fffdf7\"/><path aria-label=\"F\" fill=\"#066a72\" d=\"M95.37 632H98.77V625.1H104.82V622.25H98.77V617.81H105.85V614.96H95.37Z\"/>"
}
],
[
"banana",
{
"off": "<ellipse cx=\"199\" cy=\"676\" rx=\"10\" ry=\"25\" transform=\"rotate(10 199 676)\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>"
}
],
[
"lowC",
{
"on": "<ellipse cx=\"82\" cy=\"688\" rx=\"34\" ry=\"19\" transform=\"rotate(12 82 688)\" fill=\"#0a8f98\" fill-opacity=\"0.2\"/><ellipse cx=\"82\" cy=\"688\" rx=\"29\" ry=\"14\" transform=\"rotate(12 82 688)\" fill=\"#0a8f98\" stroke=\"#066a72\" stroke-width=\"2.4\"/><path aria-label=\"C\" fill=\"#ffffff\" d=\"M83.15 694.25C84.9 694.25 86.32 693.57 87.42 692.29L86 690.63C85.29 691.41 84.41 691.95 83.26 691.95C81.15 691.95 79.8 690.2 79.8 687.3C79.8 684.44 81.3 682.71 83.31 682.71C84.32 682.71 85.1 683.18 85.78 683.83L87.17 682.14C86.3 681.24 84.97 680.43 83.26 680.43C79.89 680.43 77.07 683 77.07 687.39C77.07 691.84 79.8 694.25 83.15 694.25Z\"/>",
"off": "<ellipse cx=\"82\" cy=\"688\" rx=\"29\" ry=\"14\" transform=\"rotate(12 82 688)\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>"
}
],
[
"lowCs",
{
"off": "<ellipse cx=\"113\" cy=\"717\" rx=\"20\" ry=\"11.5\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>",
"on": "<ellipse cx=\"113\" cy=\"717\" rx=\"25\" ry=\"16.5\" fill=\"#0a8f98\" fill-opacity=\"0.2\"/><ellipse cx=\"113\" cy=\"717\" rx=\"20\" ry=\"11.5\" fill=\"#0a8f98\" stroke=\"#066a72\" stroke-width=\"2.4\"/><path aria-label=\"C♯\" fill=\"#ffffff\" d=\"M109.2 723.22C110.75 723.22 112.02 722.62 112.99 721.48L111.73 720.01C111.1 720.7 110.32 721.18 109.3 721.18C107.42 721.18 106.22 719.62 106.22 717.05C106.22 714.5 107.55 712.97 109.34 712.97C110.24 712.97 110.93 713.38 111.54 713.96L112.77 712.46C112 711.66 110.82 710.94 109.3 710.94C106.3 710.94 103.79 713.22 103.79 717.13C103.79 721.08 106.22 723.22 109.2 723.22ZM120.11 714.97 122.27 714.65V712.82L120.11 713.16V709.75H119.49V713.26L116.96 713.62V710.22H116.32V713.72L114.14 714.06V715.86L116.32 715.53V718.78L114.14 719.1V720.9L116.32 720.58V724.14H116.96V720.49L119.49 720.12V723.66H120.11V720.02L122.27 719.69V717.88L120.11 718.2ZM119.49 715.06V718.3L116.96 718.68V715.43Z\"/>"
}
],
[
"ebR",
{
"off": "<ellipse cx=\"78\" cy=\"746\" rx=\"29\" ry=\"14\" transform=\"rotate(-12 78 746)\" fill=\"#fffdf7\" stroke=\"#8b8d7c\" stroke-width=\"1.7\"/>",
"on": "<ellipse cx=\"78\" cy=\"746\" rx=\"34\" ry=\"19\" transform=\"rotate(-12 78 746)\" fill=\"#0a8f98\" fill-opacity=\"0.2\"/><ellipse cx=\"78\" cy=\"746\" rx=\"29\" ry=\"14\" transform=\"rotate(-12 78 746)\" fill=\"#0a8f98\" stroke=\"#066a72\" stroke-width=\"2.4\"/><path aria-label=\"E♭\" fill=\"#ffffff\" d=\"M69.62 752H77.99V749.77H72.28V746.2H76.95V743.97H72.28V740.89H77.79V738.66H69.62ZM87.12 745.99C87.12 744.66 86.04 743.61 84.47 743.61C82.81 743.61 81.41 744.64 80.58 746.11V737.08H79.86V753.22H80.02C82.51 750.34 87.12 749.62 87.12 745.99ZM84.6 746.35C84.6 748.78 82.24 750.04 80.58 751.96V747.05C81.46 745.57 82.51 744.84 83.34 744.84C84.07 744.84 84.6 745.25 84.6 746.35Z\"/>"
}
],
[
"lh1",
{
"on": "<rect x=\"138\" y=\"164\" width=\"24\" height=\"26\" rx=\"11\" fill=\"#fffdf7\" stroke=\"#4c544c\" stroke-width=\"2.2\"/><ellipse cx=\"150\" cy=\"150\" rx=\"30\" ry=\"30\" fill=\"#0a8f98\" fill-opacity=\"0.2\"/><ellipse cx=\"150\" cy=\"150\" rx=\"25\" ry=\"25\" fill=\"#0a8f98\" stroke=\"#066a72\" stroke-width=\"2.6\"/><ellipse cx=\"150\" cy=\"150\" rx=\"17\" ry=\"17\" fill=\"none\" stroke=\"#ffffff\" stroke-opacity=\"0.38\" stroke-width=\"1.4\"/>",
"half": "<rect x=\"138\" y=\"164\" width=\"24\" height=\"26\" rx=\"11\" fill=\"#0a8f98\" stroke=\"#066a72\" stroke-width=\"2.2\"/><ellipse cx=\"150\" cy=\"150\" rx=\"25\" ry=\"25\" fill=\"#fffdf7\" stroke=\"#066a72\" stroke-width=\"2.6\"/><path d=\"M125.32 154A25 25 0 0 0 174.68 154Z\" fill=\"#0a8f98\"/><ellipse cx=\"150\" cy=\"150\" rx=\"25\" ry=\"25\" fill=\"none\" stroke=\"#066a72\" stroke-width=\"2.6\"/><ellipse cx=\"150\" cy=\"140\" rx=\"5\" ry=\"5\" fill=\"#ffffff\" stroke=\"#066a72\" stroke-width=\"2.2\"/><rect x=\"71.25\" y=\"134.74\" width=\"39.49\" height=\"34.8\" rx=\"6\" fill=\"#fffdf7\"/><path aria-label=\"½\" fill=\"#066a72\" d=\"M81.84 153.33H84.97V140.51H82.47C81.4 141.26 80.62 141.64 78.94 141.9V143.88H81.84ZM82.76 162.41H85.29L96.97 140.13H94.42ZM93.96 162H103.3V159.33H99C101.09 157.13 102.77 155.27 102.77 153.07C102.77 150.31 100.92 148.78 98.16 148.78C96.28 148.78 94.65 149.7 93.44 151.39L95.23 153.04C95.96 152.05 96.77 151.39 97.7 151.39C98.98 151.39 99.73 152.23 99.73 153.59C99.73 155.27 97.44 157.33 93.96 160.26Z\"/>"
}
],
[
"lh2",
{
"on": "<ellipse cx=\"150\" cy=\"236\" rx=\"30\" ry=\"30\" fill=\"#0a8f98\" fill-opacity=\"0.2\"/><ellipse cx=\"150\" cy=\"236\" rx=\"25\" ry=\"25\" fill=\"#0a8f98\" stroke=\"#066a72\" stroke-width=\"2.6\"/><ellipse cx=\"150\" cy=\"236\" rx=\"17\" ry=\"17\" fill=\"none\" stroke=\"#ffffff\" stroke-opacity=\"0.38\" stroke-width=\"1.4\"/>",
"off": "<ellipse cx=\"150\" cy=\"236\" rx=\"25\" ry=\"25\" fill=\"#fffdf7\" stroke=\"#4c544c\" stroke-width=\"2.4\"/><ellipse cx=\"150\" cy=\"236\" rx=\"17\" ry=\"17\" fill=\"none\" stroke=\"#cfc7ae\" stroke-width=\"1.4\"/>"
}
],
[
"lh3",
{
"on": "<ellipse cx=\"150\" cy=\"322\" rx=\"30\" ry=\"30\" fill=\"#0a8f98\" fill-opacity=\"0.2\"/><ellipse cx=\"150\" cy=\"322\" rx=\"25\" ry=\"25\" fill=\"#0a8f98\" stroke=\"#066a72\" stroke-width=\"2.6\"/><ellipse cx=\"150\" cy=\"322\" rx=\"17\" ry=\"17\" fill=\"none\" stroke=\"#ffffff\" stroke-opacity=\"0.38\" stroke-width=\"1.4\"/>",
"off": "<ellipse cx=\"150\" cy=\"322\" rx=\"25\" ry=\"25\" fill=\"#fffdf7\" stroke=\"#4c544c\" stroke-width=\"2.4\"/><ellipse cx=\"150\" cy=\"322\" rx=\"17\" ry=\"17\" fill=\"none\" stroke=\"#cfc7ae\" stroke-width=\"1.4\"/>"
}
],
[
"rh1",
{
"on": "<ellipse cx=\"150\" cy=\"498\" rx=\"30\" ry=\"30\" fill=\"#0a8f98\" fill-opacity=\"0.2\"/><ellipse cx=\"150\" cy=\"498\" rx=\"25\" ry=\"25\" fill=\"#0a8f98\" stroke=\"#066a72\" stroke-width=\"2.6\"/><ellipse cx=\"150\" cy=\"498\" rx=\"17\" ry=\"17\" fill=\"none\" stroke=\"#ffffff\" stroke-opacity=\"0.38\" stroke-width=\"1.4\"/>",
"off": "<ellipse cx=\"150\" cy=\"498\" rx=\"25\" ry=\"25\" fill=\"#fffdf7\" stroke=\"#4c544c\" stroke-width=\"2.4\"/><ellipse cx=\"150\" cy=\"498\" rx=\"17\" ry=\"17\" fill=\"none\" stroke=\"#cfc7ae\" stroke-width=\"1.4\"/>"
}
],
[
"rh2",
{
"on": "<ellipse cx=\"150\" cy=\"582\" rx=\"30\" ry=\"30\" fill=\"#0a8f98\" fill-opacity=\"0.2\"/><ellipse cx=\"150\" cy=\"582\" rx=\"25\" ry=\"25\" fill=\"#0a8f98\" stroke=\"#066a72\" stroke-width=\"2.6\"/><ellipse cx=\"150\" cy=\"582\" rx=\"17\" ry=\"17\" fill=\"none\" stroke=\"#ffffff\" stroke-opacity=\"0.38\" stroke-width=\"1.4\"/>",
"off": "<ellipse cx=\"150\" cy=\"582\" rx=\"25\" ry=\"25\" fill=\"#fffdf7\" stroke=\"#4c544c\" stroke-width=\"2.4\"/><ellipse cx=\"150\" cy=\"582\" rx=\"17\" ry=\"17\" fill=\"none\" stroke=\"#cfc7ae\" stroke-width=\"1.4\"/>"
}
],
[
"rh3",
{
"on": "<ellipse cx=\"150\" cy=\"666\" rx=\"30\" ry=\"30\" fill=\"#0a8f98\" fill-opacity=\"0.2\"/><ellipse cx=\"150\" cy=\"666\" rx=\"25\" ry=\"25\" fill=\"#0a8f98\" stroke=\"#066a72\" stroke-width=\"2.6\"/><ellipse cx=\"150\" cy=\"666\" rx=\"17\" ry=\"17\" fill=\"none\" stroke=\"#ffffff\" stroke-opacity=\"0.38\" stroke-width=\"1.4\"/>",
"off": "<ellipse cx=\"150\" cy=\"666\" rx=\"25\" ry=\"25\" fill=\"#fffdf7\" stroke=\"#4c544c\" stroke-width=\"2.4\"/><ellipse cx=\"150\" cy=\"666\" rx=\"17\" ry=\"17\" fill=\"none\" stroke=\"#cfc7ae\" stroke-width=\"1.4\"/>"
}
]
];
