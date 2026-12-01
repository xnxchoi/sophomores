import { PALETTE } from "@/utils/palette";
// Editorial copy and bilingual defaults for the website teaser.
// Site-editable at runtime through PayloadCMS (`home-page` collection).

export const teaser = {
  name: "sophomores",
  domain: "sophomores.co",
  launchAt: null as string | null,
  launchHint: "In ~10 days",
  openingLine: "Living on your own terms means sometimes wondering if you're the idiot.",
  problemCaptionA: "Better a fool by your own choices than clever by someone else's. Just hard to do alone.",
  problemCaptionB:
    "To people solving for set answers, this is overthinking. And the older you get, the more of them you're left with.",
  orbShrinkLine: "It's all one problem, really: no one to tell.",
  warpReverseLine: "What if everyone you could talk to were in one room?",
  preludeTitleLeft: "The best questions",
  preludeTitleRight: "come from people you haven't met yet.",
  warpPassageLine1:
    "Sit across from someone who works and dreams differently, and your own work starts to look different.",
  warpPassageLine2: "But the further you go down your own path, the rarer those people become.",
  // The caption over the warp approach (owner, 29 Nov). A featured event's own Warp caption replaces it.
  warpCaption: "Come in.",
  introduction: "We're getting some people together soon.",
  notification: "Everyone does something different. Come talk.",
  headline: "Just because you walk your own path doesn't mean you have to walk alone.",
  peopleHeadline:
    "Experienced Enough To Know Better. Curious Enough To Go Anyway.",
  invitation: "Go ahead, take a light..."
} as const;

export const teaserKo = {
  name: "sophomores",
  domain: "sophomores.co",
  launchAt: null as string | null,
  launchHint: "약 10일 후 오픈",
  openingLine: "가끔은 '나'로 산다는 것이 어리석은 일이 되곤 한다.",
  problemCaptionA: "남이 정한 대로 영리하게 사느니, 내 선택으로 바보가 되는 편이 낫다. 다만, 이 길은 혼자 가기엔 멀다.",
  problemCaptionB:
    "정답이 정해진 문제만 푸는 사람들에게 이런 얘기는 쓸데없는 고민이다. 나이가 들수록, 곁에 남는 건 그런 사람들뿐이다.",
  orbShrinkLine: "결국 하나의 문제다. 길동무가 없다는 것.",
  warpReverseLine: "말이 통하는 사람들이 한자리에 모인다면?",
  preludeTitleLeft: "내 길은 다른 길에서 더 잘 보인다.",
  preludeTitleRight: "그래서 좋은 질문은, 아직 만나지 않은 사람에게서 온다.",
  warpPassageLine1:
    "다른 일을 하고 다른 꿈을 꾸는 사람과 마주 앉으면, 내 일도 다르게 보이기 시작한다.",
  warpPassageLine2: "그런데 자기 길을 깊이 갈수록, 그런 사람을 만날 일은 점점 줄어든다.",
  warpCaption: "들어오세요.",
  introduction: "곧 사람들 좀 모아요.",
  notification: "다들 하는 일이 달라요. 와서 얘기나 해요.",
  headline: "자신만의 길이라고 외로이 걷고 싶은 것은 아니니까.",
  peopleHeadline: "알 만큼 알지만, 그래도 기어이 가보는 사람들.",
  invitation: "Go ahead, take a light..."
} as const;

/** The story after the Hero (owner-approved storyline, 30 Nov): the orbit, the texts, the closing and the light. */
export const story = {
  texts: [
    { text: "Lost track of where you are lately?" },
    { text: "It's hard to see from this close." },
    { text: "Someone a step away might see it." },
    { text: "Tell it. From the start." }
  ],
  commentaryLine1: "Those on your path hand you answers. Those off it change the question.",
  commentaryLine2: "Buried in your own life, you lose the thread. Someone from another world can often see it.",
  closingHeadline: "The boulder is still heavy. We won't push it for you. We'll keep you company on the way down.",
  lightLine: "Come on, take a light.",
  eventPitch:
    "Walking your own path, there are times and places where we all end up, around the same time. That's what we mean by right place, right time. Sophomores looks to capture that moment and bottle it, so you can control that lightning as you see fit. Your time, your terms. Right place. Right people.",
  ticketsOpenLabel: "Tickets open",
  perksLine: "Pre-register for perks when you buy tickets.",
  preRegisterLabel: "Pre-register"
} as const;

export const storyKo = {
  texts: [
    { text: "요즘 어디쯤 와 있는지 잘 모르겠죠." },
    { text: "그 안에 너무 가까이 있으면 원래 안 보여요." },
    { text: "한 발짝 떨어진 사람한테는 보이기도 해요." },
    { text: "얘기해 봐요. 처음부터." }
  ],
  commentaryLine1: "같은 길을 걷는 사람은 답을 준다. 다른 길을 걷는 사람은 질문을 바꾼다.",
  commentaryLine2: "내 삶에 파묻혀 있으면 이야기의 줄기를 잃는다. 다른 세계의 사람에게는 그게 보이기도 한다.",
  closingHeadline: "바위는 여전히 무겁다. 대신 밀어 줄 순 없어도, 내려오는 길에 얘기는 들어 줄 수 있다.",
  lightLine: "자, 불 받아요.",
  eventPitch:
    "각자 길을 걷다 예상치 못한 곳, 모두가 한데 모이게 되는 순간이 있죠. Right place, right time이라고 합니다. Sophomores는 그 순간을 담아내고자 합니다. Your time, your terms. Right place. Right people.",
  ticketsOpenLabel: "티켓 오픈",
  perksLine: "티켓 구매 시 혜택을 드려요.",
  preRegisterLabel: "사전 등록하기"
} as const;

// The teaser's chapters, in page order (Option 2 reversed teaser, 1 Dec).
export const chapters = [
  { id: "orbit", label: "The loop" },
  { id: "hero", label: "Home" },
  { id: "texts", label: "The talk" },
  { id: "contacts", label: "Take a light" }
] as const;

export const stories = [
  {
    title: "Everyone Remembers The First Year And The Last.",
    body: "Admissions and graduations get the spotlight. The stretch in between rarely gets a name.",
    tone: "blue"
  },
  {
    title: "Most Of Life Happens In That Middle Stretch.",
    body: "Enough experience to know your footing. Enough road ahead to change direction entirely.",
    tone: "dark"
  },
  {
    title: "Going Your Own Way Can Narrow The View.",
    body: "The deeper you get into your own work, the rarer it becomes to cross paths with someone outside it.",
    tone: "green"
  },
  {
    title: "A Room Where Different Paths Cross.",
    body: "Sophomores brings people building in very different worlds into the same room—to talk, trade perspective, and return to their lives with new momentum.",
    tone: "portrait"
  }
] as const;

export const storiesKo = [
  {
    title: "사람들은 입학과 졸업만 기억한다.",
    body: "시작의 설렘과 끝의 성취는 주목받지만, 정작 그사이의 시간은 쉽게 잊힌다.",
    tone: "blue"
  },
  {
    title: "하지만 가장 많은 일은 그 중간의 시간에서 일어난다.",
    body: "발디딜 곳을 알 만큼의 경험은 쌓였고, 어디로든 방향을 틀 수 있을 만큼의 여백이 남아 있는 시기.",
    tone: "dark"
  },
  {
    title: "자기 길에 몰두할수록 바운더리는 좁아진다.",
    body: "하는 일에 깊어질수록, 전혀 다른 세계의 사람과 마주칠 기회는 오히려 줄어든다.",
    tone: "green"
  },
  {
    title: "서로 다른 길이 교차하는 자리.",
    body: "Sophomores는 서로 다른 세계에서 자기만의 길을 가는 사람들을 한자리에 모읍니다. 대화를 나누고, 새로운 시야와 동력을 얻어 가는 자리입니다.",
    tone: "portrait"
  }
] as const;

// The orbit's three stages, a loop that comes back to the start (the CMS `principles` rows). The page shows each
// stage's number and line only (owner, 30 Nov); the title still names the row for editors and is not rendered.
export const principles = [
  {
    title: "Breaking away",
    body: "You step out of the expected and decide to live on your own terms.",
    color: PALETTE.orange600.hex
  },
  {
    title: "Burning bright",
    body: "Everything feels right. You're sure, and nothing seems out of reach.",
    color: PALETTE.orange400.hex
  },
  {
    title: "The low",
    body: "“Why did I ever think this would work?” “Why did I think I could, when others can't?”",
    color: PALETTE.bleu800.hex
  }
] as const;

export const principlesKo = [
  { title: "벗어나기", body: "틀에서 한 발 나와, 내 방식대로 살아 보기로 한다.", color: PALETTE.orange600.hex },
  { title: "타오르기", body: "모든 게 맞는 것 같다. 확신이 서고, 뭐든 해낼 수 있을 것 같다.", color: PALETTE.orange400.hex },
  {
    title: "가라앉기",
    body: "‘내가 왜 될 거라고 생각했지?’ ‘남들도 못 한 걸, 왜 나는 될 거라 믿었을까?’",
    color: PALETTE.bleu800.hex
  }
] as const;

export const messages = [
  {
    from: "From: sophomores",
    text: "Our first gathering is a single evening in Seoul for people building across different fields."
  },
  {
    from: "From: sophomores",
    text: "One room, unhurried conversation, and music until late. Capacity is kept intentionally small."
  },
  {
    from: "From: sophomores",
    text: "Ticket access opens soon. Full venue details are shared with confirmed guests."
  }
] as const;

export const messagesKo = [
  {
    from: "From: sophomores",
    text: "첫 번째 모임은 서로 다른 영역에서 자기만의 일을 만들어가는 사람들을 위한 하룻밤의 자리입니다."
  },
  {
    from: "From: sophomores",
    text: "밀도 있는 대화와 음악, 그리고 예상치 못한 만남을 위해 제한된 인원으로만 진행됩니다."
  },
  {
    from: "From: sophomores",
    text: "티켓은 곧 오픈되며, 구체적인 장소와 안내는 참석이 확정된 분들께 전달됩니다."
  }
] as const;

export const values = [
  {
    image: "/teaser/orb-blue.webp",
    body: "A little experience.\nA lot left to discover.\n\nNot beginners. Not finished."
  },
  {
    image: "/teaser/orb-pink.webp",
    body: "Less performing.\nMore being there.\n\nGood company is a beginning, not a credential."
  },
  {
    image: "/teaser/orb-gold.webp",
    body: "One room.\nUnexpected connections.\n\nLet’s see what happens next."
  }
] as const;
