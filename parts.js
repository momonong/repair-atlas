// Assembled coordinates in mm. Exploded displacements & viewing angles are
// presentation choices. Anchors for the leader lines are in assembly space.
const catalogue = 'https://www.tatung.com/Product/Consumer/5037'
const manual = 'https://www.tage.com.tw/uploads/about_expo_intro/file/1753239646820.pdf'
const photo = 'https://www.mobile01.com/topicdetail.php?f=729&t=5258809'
const bottom = 'https://www.mobile01.com/topicdetail.php?f=729&t=3546229'
export const parts = /* @__PURE__ */ [
 // id, title, description, displacement, callout anchor, initial orbit, reference
 ['knob','鍋蓋鈕','頂面有三組同心弧紋。轉到下方，可以看到握把與鍋蓋相接的圓座。',[0,574,0],[-17,254,12],[-24,28]],
 ['lid','外鍋蓋','圓頂罩住外鍋，讓蒸氣留在鍋內。沿著邊緣看，可以看到薄板向外捲起的輪廓。',[0,505,0],[106,207,62],[-24,21]],
 ['smallLid','內鍋蓋','這是搭配內鍋的小蓋，頂端有獨立的小提鈕。圖中與其他配件一起展示。',[0,430,0],[-94,191,60],[-18,27]],
 ['bowl','內鍋','盛放米與食材的不鏽鋼容器。切到剖面，可以看見它與外鍋之間留給水和蒸氣的空間。',[0,381,0],[95,124,57],[-22,33]],
 ['tray','蒸盤','盤面的圓孔讓蒸氣通過，底下的支腳將盤面墊高。這裡把配件一起展開，實際組合依料理而異。',[0,346,0],[-79,67,52],[-25,38]],
 ['basin','外鍋','外鍋盛水，底部受熱後產生蒸氣。上緣向外翻折，包住翠綠外殼的鍋口。',[0,179,0],[108,123,58],[-24,30]],
 ['left','左耳把與掛架','面向正面開關時，鍋蓋架位於左耳把。金屬架兩端固定在握把兩側，用來放置鍋蓋。',[-126,0,0],[-154,181,21],[-52,20]],
 ['right','右耳把','面向正面開關時，右側是單純的防燙提把。握把末端略微上翹，側邊以螺絲固定。',[126,0,0],[154,181,21],[53,21]],
 ['body','烤漆外殼','外殼包覆外鍋與底部機構。轉到背面，可以看到電源線的插座。',[0,0,0],[108,95,69],[-24,16]],
 ['panel','開關面板','正面的按把沿著滑槽移動，下方是煮飯指示燈。翻到側面可以看到面板如何貼合鍋身。',[-278,11,102],[0,42,148],[-22,12]],
 ['heat','加熱組','電熱管把熱傳給外鍋底部。在「看運作」選「燈亮不熱」，再按「看電熱管」觀察管內電熱絲的斷點。管路形狀為示意。',[0,-104,0],[77,43,43],[18,-47],bottom],
 ['thermostat','溫控與保溫組','溫度限制開關控制煮飯加熱，保溫片提供較低功率的熱。這裡簡化了支架、接點與連桿，省略配線。',[0,-163,0],[-18,25,39],[-32,-32],photo],
 ['base','底蓋','底蓋隔開下方的機構與桌面。翻面可見沖壓凹槽、固定點和通風孔的示意排列。',[0,-219,0],[74,10,48],[-20,-40],manual],
 ['feet','防滑腳墊','四個腳墊支撐鍋身，讓底蓋與桌面之間留有空隙。',[0,-268,0],[-86,6,43],[-32,28]]
].map(([id,name,description,move,anchor,view,href=catalogue],i)=>({
 id,name,description,move,anchor,view,href,number:String(i+1).padStart(2,'0'),
 link:href===catalogue?'大同產品照片':href===manual?'系列說明書 PDF':'同系列拆機照'
}))
