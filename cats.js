// Eight cats. Each has its own look, idle personality and one signature mechanic
// (the mechanic itself lives in the song chart: half-beats, 3/4, two-bar phrases,
// reversed or mirrored answers, double taps).
export const CATS = [
  {
    id: 'ginger', label: '橘子', breed: '橘猫', trait: '判定更宽松', intro: '慢悠悠的吃货，最适合入门',
    look: { fur: '#ffb86c', shade: '#f09848', mark: '#d97736', cream: '#fff8ee', line: '#523428', inner: '#ffa3af', iris: ['#5c3828', '#b87648'], pattern: 'stripes', ear: 'normal', chubby: .06, acc: 'fish', mat: '#f2a699', matDark: '#d97b6c' },
    move: { bob: 1, tilt: .8, bounce: 0, sway: 0 },
    win: '吃饱了，再唱一首也行', lose: '喵……先去吃点东西',
  },
  {
    id: 'patch', label: '团子', breed: '奶牛猫', trait: '爱抢半拍', intro: '坐不住的派对猫',
    look: { fur: '#fcf9f5', shade: '#e6dfea', mark: '#2f2a33', cream: '#ffffff', line: '#3e3540', inner: '#ffa6b8', iris: ['#44526e', '#8ca0c4'], pattern: 'cow', ear: 'normal', chubby: 0, acc: 'bowtie', mat: '#bca8de', matDark: '#947ec2' },
    move: { bob: 1.7, tilt: 1.3, bounce: .6, sway: 0 },
    win: '跟上了！下次更快哦', lose: '太慢啦，盯紧半拍',
  },
  {
    id: 'pudding', label: '布丁', breed: '布偶猫', trait: '三拍子圆舞曲', intro: '下雨天最爱转圈圈',
    look: { fur: '#fbf3e8', shade: '#eadccb', mark: '#9a7f6a', cream: '#fffaf3', line: '#5a4638', inner: '#f6b2b8', iris: ['#2f63b0', '#8fc0ef'], pattern: 'points', ear: 'tufted', fluff: 1, chubby: .04, acc: 'flower', mat: '#bcd6e8', matDark: '#7fa6c4' },
    move: { bob: .5, tilt: .9, bounce: 0, sway: 1 },
    win: '一、二、三……转一圈！', lose: '跟着三拍子，慢慢来',
  },
  {
    id: 'coco', label: '可可', breed: '暹罗猫', trait: '一次唱两小节', intro: '话超多，记性要好',
    look: { fur: '#f3e6d2', shade: '#e2ceb1', mark: '#4a3426', cream: '#faf1e4', line: '#3d2a20', inner: '#d9a59c', iris: ['#2f63b8', '#7fb2f0'], pattern: 'siamese', ear: 'big', chubby: -.04, acc: 'scarf', mat: '#e7c48c', matDark: '#c39552' },
    move: { bob: 1.2, tilt: .6, bounce: 0, sway: 0, chatter: 1 },
    win: '说了这么多你都记住了？', lose: '我再说一遍，听好啦',
  },
  {
    id: 'tabby', label: '栗子', breed: '狸花猫', trait: '有时要倒着摸', intro: '傲娇的屋顶巡逻员',
    look: { fur: '#c9a57c', shade: '#a8845f', mark: '#5e4330', cream: '#fff6e8', line: '#3f2f22', inner: '#efa09c', iris: ['#465e3d', '#9cbf6e'], pattern: 'tabbyM', ear: 'normal', chubby: 0, acc: 'bell', mat: '#a9c794', matDark: '#7a9c64' },
    move: { bob: .7, tilt: .4, bounce: 0, sway: 0, aloof: 1 },
    win: '哼，还算合拍', lose: '倒着来都不会？',
  },
  {
    id: 'coal', label: '煤球', breed: '黑猫', trait: '有时左右颠倒', intro: '住在镜子里的夜猫',
    look: { fur: '#2e2a33', shade: '#25212b', mark: '#2e2a33', cream: '#3b3642', line: '#0f0d12', rim: '#8a7aa6', inner: '#8a5a70', iris: ['#c9a22a', '#f5dc6a'], pattern: 'solid', ear: 'normal', chubby: 0, acc: 'moon', glow: 1, mat: '#6a5a8e', matDark: '#43386a' },
    move: { bob: .8, tilt: 1.1, bounce: 0, sway: 0, float: 1 },
    win: '镜子里的你，也赢了', lose: '左边……还是右边？',
  },
  {
    id: 'snow', label: '雪球', breed: '折耳白猫', trait: '要连拍两下', intro: '游戏机前的夜猫子',
    look: { fur: '#fdfdfd', shade: '#e7ebf0', mark: '#fdfdfd', cream: '#ffffff', line: '#48505c', inner: '#f6b6c4', iris: ['#3f86d6', '#9cc8f2'], iris2: ['#c9812a', '#f0bf6c'], pattern: 'none', ear: 'fold', chubby: .05, acc: 'headphones', mat: '#9fd3c7', matDark: '#5fa596' },
    move: { bob: 1.4, tilt: .5, bounce: 1, sway: 0 },
    win: '通关！先存个档', lose: '再按快一点点',
  },
  {
    id: 'calico', label: '三花', breed: '三花猫', trait: '所有招式混着来', intro: '派对的主人，隐藏的猫', hidden: true,
    look: { fur: '#fffaf2', shade: '#efe3d4', mark: '#e08a3c', mark2: '#3b332f', cream: '#ffffff', line: '#4a3228', inner: '#ffa3af', iris: ['#5c7a3a', '#a6c46a'], pattern: 'calico', ear: 'normal', chubby: .02, acc: 'partyhat', mat: '#f0a8c8', matDark: '#c96a96' },
    move: { bob: 1.3, tilt: 1, bounce: .5, sway: 0 },
    win: '派对最棒的就是你！', lose: '派对才刚开始呢',
  },
];
