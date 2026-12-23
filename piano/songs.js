'use strict';

// Each phrase pairs the white keys with their duration in beats.
// g, a, b are below middle C, 8 is high Do. h = half a beat, d = one and a half.
const kidsSongs = [
  {
    id:'star', title:'小星星', bpm:102,
    phrases:['1155665','4433221','5544332','5544332','1155665','4433221'],
    rhythm:['1111112']
  },
  {
    id:'tiger', title:'兩隻老虎', bpm:105,
    phrases:['1231','1231','345','345','565431','565431','151','151'],
    rhythm:['1111','1111','112','112','hhhh11','hhhh11','112','112']
  },
  {
    id:'lamb', title:'瑪莉有隻小綿羊', bpm:108,
    phrases:['3212333','222355','32123333','22321'],
    rhythm:['dh11112','112112','dh111111','11114']
  },
  {
    id:'bridge', title:'倫敦鐵橋', bpm:104,
    phrases:['5654345','234345','5654345','2531'],
    rhythm:['dh11112','112112','dh11112','2114']
  },
  {
    id:'joy', title:'歡樂頌', bpm:118,
    phrases:['33455432','1123322','33455432','1123211','2231','23431','23432','125','33455432','1123211'],
    rhythm:['11111111','1111dh2','11111111','1111dh2','1111','1hh11','1hh11','112','11111111','1111dh2']
  }
];

const popSongs = [
  {
    id:'golden', title:'Golden', artist:'HUNTR/X', bpm:104,
    phrases:['336666','33552','55554443','55554443','231668','76552','55554443','55554443'],
    rhythm: ['hhhh11','hhh1d','hhhhhhh2','hhhhhhh2','hhh111','hhh1d','hhhhhhh2','hhhhhhh2']
  },
  {
    id:'soda', title:'Soda Pop', artist:'Saja Boys', bpm:100,
    phrases:['686542','686542','66445','666444','686542','686542','66445','666444'],
    rhythm: ['hhhh11','hhhh11','hhhh2','1hhhh1','hhhh11','hhhh11','hhhh2','1hhhh2']
  },
  {
    id:'apt', title:'APT.', artist:'ROSÉ & Bruno Mars', bpm:112,
    phrases:['666666','666665','666666','65656','666666','666665','666666','65656'],
    rhythm: ['hh1hh1','hh1hh1','hh1hh1','hh1h1','hh1hh1','hh1hh1','hh1hh1','hh1h2']
  },
  {
    id:'done', title:"How It's Done", artist:'HUNTR/X', bpm:100,
    phrases:['7777','33243','33324423','7777','33243','7738887','7733887'],
    rhythm: ['hhh1','hh111','hh11hh11','hhh1','hh111','hh11hh2','hhhh112']
  },
  {
    id:'zoo', title:'Zoo', artist:'Shakira', bpm:104,
    phrases:['665688','55564','21244','1134','665688','55564','21244','11348'],
    rhythm: ['hhhh11','hhhhd','hhhhd','hh12','hhhh11','hhhhd','hhhhd','hh112']
  },
  {
    id:'snow', title:'Let It Go', artist:'Idina Menzel', bpm:87,
    phrases:['ab1gg2','1aaaab1','ab1g332','123343','2121'],
    rhythm: ['hh2hh2','hhhhhh2','hh2hhhd','hhhhhh','hh12']
  },
  {
    id:'friday', title:'星期五晚上', artist:'Energy', bpm:108,
    phrases:['22343234','53','22343456','85','654444','654444','654222','566'],
    rhythm: ['hhh111h3','h3','hhh111h3','h2','hhhhh1','hhhhh1','hhhhh1','1h3']
  },
  {
    id:'dora', title:'哆啦A夢', artist:'哆啦A夢之歌', bpm:98,
    phrases:['113635','653432','a2247','65443','ab12','113635','653432','a2247','654432','b21'],
    rhythm: ['hhhhh1','hhhhh1','hhh11','hh1h1','hh12','hhhhh1','hhhhh1','hhh11','hhhhhh','112']
  },
  {
    id:'totoro', title:'龍貓', artist:'豆豆龍', bpm:96,
    phrases:['1234531','54242b','431','a14351','343434','312','1234531','54242b','431'],
    rhythm: ['hhhh1h1','1h11h1','1h2','hhhh11','hhhhhh','hh2','hhhh1h1','1h11h1','1h3']
  },
  {
    id:'pokemon', title:'目標是寶可夢大師', artist:'松本梨香', bpm:96,
    phrases:['3132','1112','122113a1','221121','a321a1','a121','1a1a1','g1211143','agag111'],
    rhythm: ['1hh2','hhhh','1hhh1hhh','dhhhhd','1hhhhh','hh1d','hhhhd','hhh11hhh','hhhh1h2']
  },
  {
    id:'slam', title:'直到世界的盡頭', artist:'WANDS', bpm:88,
    phrases:['444444','4323','g167','55535','3455443','342','a155443','342'],
    rhythm: ['hhhhhh','hhh3','111h','hh1hh','111hhh1','hh2','hh1hhh1','hh3']
  }
];
