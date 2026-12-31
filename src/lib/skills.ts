import { addDays, ymd } from './dates'
import { checksOn, eventsOn, openTasks } from './derive'
import type { Lists, Profile, SkillData, Topic } from './types'

/* Skills for each condition in the profile. Every "why" says only what its sources support, including the limits. */
export type Evidence = 'studies' | 'advice' | 'experience' | 'idea'
export const EVIDENCE: Record<Evidence, { label: string; means: string; tone: 'good' | 'info' | 'neutral' }> = {
  studies: { label: 'Tested in studies', means: 'Researchers tested this. The limits are written with each skill.', tone: 'good' },
  advice: { label: 'Expert advice', means: 'Health services or autism organisations recommend it. It is less tested.', tone: 'info' },
  experience: { label: 'Lived experience', means: 'Many people report that it helps. There is little or no proof yet.', tone: 'neutral' },
  idea: { label: 'Our own idea', means: 'LifeOS made this from what experts describe. Nobody has tested it. Try it and see if it fits you.', tone: 'neutral' },
}
export type Tool = 'activate' | 'touch' | 'worry' | 'ladder' | 'breathe' | 'signs' | 'rhythm' | 'wait' | 'ground' | 'present' | 'delay' | 'reassure' | 'listen' | 'voice' | 'adjust' | 'attack' | 'attacks' | 'pace' | 'gentle' | 'split' | 'timer' | 'plan' | 'move' | 'together' | 'pause' | 'inbox' | 'energy' | 'quiet' | 'help' | 'change' | 'unmask' | 'flex' | 'dose' | 'bridge' | 'adapt' | 'stop' | 'opposite' | 'facts' | 'box' | 'crisis' | 'asking' | 'enough' | 'coin' | 'less' | 'money' | 'night' | 'log' | 'tell' | 'noreply' | 'line' | 'mindful' | 'card' | 'diary'
export interface Skill { id: string; topics: Topic[]; title: string; when: string; steps: string[]; why: string; evidence: Evidence; tool: Tool; sources: [string, string][]
  /** Only for people who have all of these together. */ all?: Topic[]
  /** Shown to everyone who opens the skill. */ care?: string
  /** Shown only to people with that topic. */ careFor?: Partial<Record<Topic, string>>
  /** Never offered to people with one of these topics, whatever else they have. */ notFor?: Topic[] }
const NAS_FATIGUE: [string, string] = ['National Autistic Society: autistic fatigue', 'https://www.autism.org.uk/advice-and-guidance/mental-health/autistic-fatigue']
const NAS_MELT: [string, string] = ['National Autistic Society: meltdowns', 'https://www.autism.org.uk/advice-and-guidance/behaviour/meltdowns/all-audiences']
const BURNOUT: [string, string] = ['Study of 1,127 posts on autistic burnout', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8992925']
const NHS_ADHD: [string, string] = ['NHS Leicestershire: ADHD in daily life', 'https://www.leicspart.nhs.uk/while-you-wait/adhd/strategies-and-support/']
const NHS_EAST: [string, string] = ['NHS East London: adult ADHD', 'https://www.elft.nhs.uk/adult-adhd-services/support-available']

const NHS_ANX: [string, string] = ['NHS: managing anxiety', 'https://www.nhs.uk/every-mind-matters/mental-health-issues/anxiety/']
const MIND_PTSD: [string, string] = ['Mind: self-care for PTSD', 'https://www.mind.org.uk/information-support/types-of-mental-health-problems/post-traumatic-stress-disorder-ptsd/self-care-for-ptsd/']
const MIND_BIP: [string, string] = ['Mind: self-care for bipolar disorder', 'https://www.mind.org.uk/information-support/types-of-mental-health-problems/bipolar-disorder/self-care/']
const NHS_MIG: [string, string] = ['NHS: migraine', 'https://www.nhs.uk/conditions/migraine/']
const BDA: [string, string] = ['British Dyslexia Association: adjustments at work', 'https://www.bdadyslexia.org.uk/advice/adults/in-the-workplace/reasonable-adjustments-in-the-workplace']
const NICE_ME: [string, string] = ['NICE on ME/CFS', 'https://www.nice.org.uk/news/article/nice-me-cfs-guideline-outlines-steps-for-better-diagnosis-and-management']

const CLEVELAND: [string, string] = ['Cleveland Clinic: AuDHD', 'https://health.clevelandclinic.org/audhd']
const APA_AUDHD: [string, string] = ['American Psychiatric Association: autism and ADHD together', 'https://www.psychiatry.org/News-room/APA-Blogs/When-Autism-and-ADHD-Occur-Together']
const AUDHD_STUDY: [string, string] = ['Study with women who have both diagnoses', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12923626/']
const NAS_PTSD: [string, string] = ['National Autistic Society: PTSD in autistic people', 'https://autism.org.uk/advice-and-guidance/professional-practice/ptsd-autism']
const COCHRANE_BPD: [string, string] = ['Cochrane review on borderline, 2020', 'https://www.cochrane.org/CD012955']
const MIND_PD: [string, string] = ['Mind: self-care for personality disorder', 'https://www.mind.org.uk/information-support/types-of-mental-health-problems/personality-disorders/self-care/']
const MIND_BPD: [string, string] = ['Mind: self-care for borderline', 'https://www.mind.org.uk/information-support/types-of-mental-health-problems/borderline-personality-disorder-bpd/self-care/']
const MIND_TRAUMA: [string, string] = ['Mind: coping with trauma', 'https://www.mind.org.uk/information-support/types-of-mental-health-problems/trauma/coping-with-trauma/']
const MIND_MANIA: [string, string] = ['Mind: self-care for hypomania and mania', 'https://www.mind.org.uk/information-support/types-of-mental-health-problems/hypomania-and-mania/self-care/']
const OCPD: [string, string] = ['Review of obsessive-compulsive personality disorder', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10187387/']
const HELSANA: [string, string] = ['Helsana: bullying at work', 'https://www.helsana.ch/de/blog/psyche/psychische-erkrankungen/mobbing-am-arbeitsplatz.html']
const CHILDLINE: [string, string] = ['Childline: online bullying', 'https://childline.org.uk/info-advice/bullying-abuse-safety/types-bullying/online-bullying/']

export const SKILLS: Skill[] = [
  { id: 'split', topics: ['adhd', 'anxiety'], title: 'Make the first step tiny', when: 'You cannot start, or a task feels too big.', tool: 'split', evidence: 'advice',
    steps: ['Pick one task.', 'Write a first step that takes about two minutes, such as “open the document”.', 'Write the next two small steps.', 'Do only the first one. Then decide again.'],
    why: 'NHS services advise small steps and about three key tasks a day, so the list does not overwhelm you. In a review of 43 studies on behaviour therapy for ADHD, training in organising was linked to better results. The authors call that a first hint, not proof. Mind suggests small first steps too, when a task worries you.',
    sources: [NHS_ADHD, ['Mind: self-care for anxiety', 'https://www.mind.org.uk/information-support/types-of-mental-health-problems/anxiety-and-panic-attacks/self-care/'], ['Review of therapy parts for ADHD, 43 studies', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11683884/']] },
  { id: 'timer', topics: ['adhd'], careFor: { autism: 'If stopping in deep focus is hard, choose a longer block and use “A bridge to the next task”.' }, title: 'Work in short blocks', when: 'You lose track of time or drift away.', tool: 'timer', evidence: 'advice',
    steps: ['Choose one task.', 'Start a timer. 25 minutes is common, and 10 is fine too.', 'Work only on that task.', 'Take a 5 minute break when it ends.'],
    why: 'NHS services suggest 25 minutes of work and then a 5 minute break. Change the length until it fits you.', sources: [NHS_ADHD] },
  { id: 'plan', topics: ['adhd'], title: 'If-then plans', when: 'You know what to do, but forget it in the moment.', tool: 'plan', evidence: 'studies',
    steps: ['Choose a clear moment, such as “when I close the front door”.', 'Choose one small action for that moment.', 'Write it as: if this happens, then I do that.', 'Read your plan once in the morning.'],
    why: 'In several small studies, children with ADHD controlled themselves better with if-then plans. We found no good test in adults yet, but therapists use it with adults too.',
    sources: [['Gawrilow and Gollwitzer, 2008', 'https://www.socmot.uni-konstanz.de/publications/implementation-intentions-facilitate-response-inhibition-adhd-children'], ['APSARD: use with adults', 'https://apsard.org/?p=4314']] },
  { id: 'move', topics: ['adhd'], notFor: ['fatigue'], careFor: { bipolar: 'If you are already very energetic, choose calm movement and not in the late evening.', pain: 'Start with less time and stay below your pain limit.', migraine: 'Not during an attack.' }, title: 'Move before you focus', when: 'You feel restless or foggy before work.', tool: 'move', evidence: 'studies',
    steps: ['Choose a movement you like, such as fast walking or cycling.', 'Move for 10 to 30 minutes so that your heart beats faster.', 'Drink water.', 'Start your most important task directly after.'],
    why: 'A 2025 review of 8 papers with 373 people found that adults with ADHD could stop impulses better after exercise. Regular exercise showed the larger effect. The studies were small.',
    sources: [['Review of exercise in adult ADHD, 2025', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11907377/']] },
  { id: 'inbox', topics: ['adhd'], title: 'One place for everything', when: 'You forget appointments, ideas or tasks.', tool: 'inbox', evidence: 'advice',
    steps: ['Write it down as soon as you think of it.', 'Always use the same place. LifeOS can be that place.', 'For important things, set two reminders, not one.', 'Look at the list at the same time every day.'],
    why: 'NHS services advise one central place, a daily routine and two reminders. This is also part of behaviour therapy for ADHD, which reduced symptoms in several reviews of studies. A list alone is not the same as therapy.',
    sources: [NHS_ADHD, ['Cochrane review of therapy for adult ADHD', 'https://pubmed.ncbi.nlm.nih.gov/29566425/']] },
  { id: 'pause', topics: ['adhd'], title: 'Pause before you react', when: 'You want to answer, buy or quit something right now.', tool: 'pause', evidence: 'advice',
    steps: ['Do nothing for one minute. Put the phone down.', 'Breathe out slowly.', 'Ask: will I still want this tomorrow?', 'For a message, write a draft and send it later.'],
    why: 'NHS adult ADHD services list pausing before reacting as a helpful habit. We found no separate study of it.', sources: [NHS_EAST] },
  { id: 'together', topics: ['adhd'], careFor: { autism: 'Choose someone who does not expect you to talk. A video call without sound counts too.' }, title: 'Work next to someone', when: 'You cannot begin alone.', tool: 'together', evidence: 'experience',
    steps: ['Ask one person to work near you, in the room or on a video call.', 'Tell them what you will do.', 'Both work quietly on your own things.', 'Tell them at the end what you finished.'],
    why: 'This is called body doubling. Many people with ADHD like it, but there is no clear proof. One small test with 12 people found faster work. Some people focus worse with others near them.',
    sources: [['Small study on body doubling, 2025', 'https://arxiv.org/abs/2509.12153'], ['Popular Science: what experts say', 'https://www.popsci.com/health/body-doubling-focus-benefits/']] },
  { id: 'energy', topics: ['autism', 'fatigue'], title: 'Plan with an energy budget', when: 'You are often exhausted, or you do too much on good days.', tool: 'energy', evidence: 'advice',
    steps: ['Set how much energy you can spend today.', 'Write what takes energy, such as a meeting or shopping.', 'Write what gives energy back, such as quiet or your interest.', 'Plan something that gives energy after something that takes it.'],
    why: 'The National Autistic Society calls this energy accounting. In a study of online posts, many autistic people described managing energy like this to avoid burnout. It has not been tested much. For ME/CFS, the guideline body NICE recommends resting and staying inside your energy limit.', sources: [NAS_FATIGUE, BURNOUT, NICE_ME],
    careFor: { fatigue: 'Do not push through. Getting worse after effort is a main sign of ME/CFS. NICE advises against fixed programmes that raise activity step by step.' } },
  { id: 'overload', topics: ['autism'], title: 'Act at the first signs of overload', when: 'It gets too loud, too bright or too much.', tool: 'quiet', evidence: 'advice',
    steps: ['Notice your early signs, such as pacing, going quiet or irritation.', 'Go to a quiet place, or turn light and sound down.', 'Use what calms you: music, pressure, movement, a familiar object.', 'Take time. You do not have to talk or explain.'],
    why: 'The National Autistic Society explains that there are often signs before a meltdown, and that it can still be prevented then by removing triggers and calming down.', sources: [NAS_MELT] },
  { id: 'kit', topics: ['autism'], title: 'Pack a sensory kit', when: 'You go somewhere noisy, bright or crowded.', tool: 'help', evidence: 'advice',
    steps: ['Choose two or three things that help you.', 'Examples: ear defenders, headphones, dark glasses, something for your hands.', 'Keep them together in one bag.', 'Use them early, not only when it is too much.'],
    why: 'The National Autistic Society suggests headphones with calm music, ear defenders, dark or coloured glasses and avoiding crowds.', sources: [NAS_MELT] },
  { id: 'change', topics: ['autism'], careFor: { adhd: 'Write it down now, not later. Two minutes are enough.' }, title: 'Prepare for a change', when: 'Something new or different is coming.', tool: 'change', evidence: 'advice',
    steps: ['Write what will be different.', 'Write what stays the same.', 'Write what you do if it goes wrong.', 'Plan a calm activity for after it.'],
    why: 'The National Autistic Society says that predictability matters. It suggests explaining the change, naming what stays the same and planning something calm afterwards.', sources: [NAS_MELT] },
  { id: 'unmask', topics: ['autism'], title: 'Time without a mask', when: 'You had to act “normal” for hours.', tool: 'unmask', evidence: 'advice',
    steps: ['Reserve time today where nobody expects anything.', 'Choose a place where you feel safe.', 'Move, stim or be silent as you like.', 'Do something from your special interest.'],
    why: 'The National Autistic Society advises time every day to be yourself. In the study of online posts, masking was the most common reason that people gave for burnout.', sources: [NAS_FATIGUE, BURNOUT] },
  { id: 'mindful', topics: ['autism'], title: 'Short attention exercise', when: 'You are anxious or tense, but not in a crisis.', tool: 'mindful', evidence: 'studies', careFor: { ptsd: 'Keep your eyes open. If memories come up, stop and use “Come back to here and now”.' },
    steps: ['Sit or stand comfortably. Your eyes can stay open.', 'Notice one thing: a sound, your feet, or an object.', 'When your thoughts go away, come back to it.', 'Stop if it feels unpleasant. Another skill may fit you better.'],
    why: 'In a study with 89 autistic adults, a 6 week mindfulness app lowered anxiety and stress compared with waiting. A smaller study found similar results. Both tested full programmes, not one short exercise.',
    sources: [['Mindfulness app study, 2025', 'https://dspace.mit.edu/handle/1721.1/162468'], ['Pilot study, 2020', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7418273/']] },
  // ---------- depression ----------
  { id: 'activate', topics: ['depression'], title: 'One small good thing', when: 'You have no drive and nothing feels worth it.', tool: 'activate', evidence: 'studies',
    steps: ['Think of something that mattered to you or felt good before.', 'Make it very small, such as 5 minutes outside or one song.', 'Give it a fixed time.', 'Do it even without the wish to do it. Then notice your mood.'],
    why: 'This is the core of behavioural activation. A Cochrane review found that this therapy may work about as well as other talking therapies for depression. The certainty was limited, and most results were short term. One small step is not the full therapy.',
    sources: [['Cochrane review, 2020', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7390059'], ['NHS Manchester: behavioural activation', 'https://www.gmmh.nhs.uk/behavioural-activation']],
    careFor: { bipolar: 'If your mood is already high, choose something calm instead of adding more activity.', fatigue: 'Choose something that stays inside your energy limit.', pain: 'Stop before the pain gets stronger.' } },
  { id: 'touch', topics: ['depression', 'bpd', 'pd', 'bullying'], title: 'One short message', when: 'You have withdrawn from people.', tool: 'touch', evidence: 'advice',
    steps: ['Choose one person who is good for you.', 'Send one short sentence. You do not have to explain anything.', 'You can say how you want contact, such as “only writing today”.', 'If nobody comes to mind, a helpline counts too.'],
    why: 'The NHS advises people with depression to stay in touch with others, because contact can lift mood and gives you someone to talk to. Mind suggests writing to a friend when you feel lonely with a personality disorder.', sources: [MIND_PD, ['NHS: how to cope with depression', 'https://www.nhs.uk/mental-health/self-help/tips-and-support/cope-with-depression/']] },
  // ---------- anxiety ----------
  { id: 'worry', topics: ['anxiety'], title: 'Worry time', when: 'Worries come all day long.', tool: 'worry', evidence: 'advice',
    steps: ['Write the worry down when it comes. Then go back to what you were doing.', 'Choose one time a day for worries, 10 to 15 minutes.', 'In that time, ask: can I do something about it?', 'If yes, plan one step. If no, let it go for today.'],
    why: 'The NHS recommends worry time as a self-help method from cognitive behavioural therapy.', sources: [['NHS: tackling your worries', 'https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/tackling-your-worries']],
    careFor: { ocd: 'If you repeat the list to feel certain, it can become a compulsion. Then leave this skill out.' } },
  { id: 'ladder', topics: ['anxiety'], title: 'Fear ladder', when: 'You avoid something because it frightens you.', tool: 'ladder', evidence: 'advice',
    steps: ['Write down situations you avoid.', 'Rate each from 0 to 100 for fear.', 'Start with the easiest one. Stay until the fear is about half as strong.', 'Repeat it. Go up only when it feels manageable.'],
    why: 'The NHS explains that avoiding fears can make them grow, and that facing them in small steps helps. Therapists call this exposure.', sources: [['NHS: facing your fears', 'https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/facing-your-fears']],
    care: 'Use it for everyday fears that are not really dangerous. If the fear is very strong, do it with a therapist.', notFor: ['ptsd'], careFor: { ocd: 'For OCD, this works best with a therapist who knows exposure with response prevention.', autism: 'Noise or light that hurts you is not a fear to train away. Protect yourself from it.', bullying: 'Do not use it for people who hurt you. That is not a fear to train away.' } },
  { id: 'breathe', topics: ['anxiety', 'bpd', 'pd', 'bullying'], title: 'Breathe out slowly', when: 'Your body is tense or your heart beats fast.', tool: 'breathe', evidence: 'advice',
    steps: ['Sit or stand. Let your shoulders drop.', 'Breathe in gently through your nose.', 'Breathe out more slowly than you breathed in.', 'Go on for a few minutes. Do not force it.'],
    why: 'The NHS lists breathing and relaxation exercises among the things that can calm anxiety. Mind also suggests counting ten deep breaths for people with a personality disorder.', sources: [NHS_ANX, MIND_PD], care: 'Stop if you feel dizzy. New chest pain or trouble breathing needs medical help, not an exercise.' },
  // ---------- bipolar ----------
  { id: 'signs', topics: ['bipolar'], title: 'My early signs', when: 'You want to notice a high or a low early.', tool: 'signs', evidence: 'studies',
    steps: ['Write what changes first when you go up, such as less sleep or many plans.', 'Write what changes first when you go down.', 'Write what you do then and whom you call.', 'Show it to someone you trust while you are well.'],
    why: 'In a Cochrane review, people who learned to notice early signs, in addition to their usual treatment, stayed well for longer. Many of the studies did not report their main results, so the effect is not certain.',
    sources: [['Cochrane review on early signs', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6544804'], MIND_BIP], care: 'If your signs appear, contact your treatment team early. Do not change your medicine on your own.' },
  { id: 'rhythm', topics: ['bipolar'], title: 'The same rhythm every day', when: 'Your days and nights shift.', tool: 'rhythm', evidence: 'studies',
    steps: ['Choose a fixed time to get up, also at weekends.', 'Choose a fixed time to wind down in the evening.', 'Eat and take your medicine at the same times.', 'Protect your sleep most when you feel very energetic.'],
    why: 'A therapy that steadies daily rhythms has been tested together with medicine and may delay new episodes. Mind adds that poor sleep can trigger or prolong an episode.', sources: [['Review of therapies for bipolar disorder', 'https://psychiatrist.com/read-pdf/18291'], MIND_BIP], care: 'Tell your treatment team if you sleep much less for several nights and still feel full of energy.' },
  { id: 'wait', topics: ['bipolar'], title: 'Wait before big decisions', when: 'You feel great and want to buy, start or quit something big.', tool: 'wait', evidence: 'experience',
    steps: ['Write the idea down, so it is not lost.', 'Wait two days and sleep both nights.', 'Tell one person you trust about it.', 'Decide only when your energy is normal again.'],
    why: 'Mind advises talking to someone you trust when money feels out of control, and planning ahead while you are well. The two days are our own suggestion. They have not been tested.', sources: [MIND_BIP] },
  // ---------- ptsd ----------
  { id: 'ground', topics: ['ptsd'], title: 'Come back to here and now', when: 'A memory feels as if it is happening again.', tool: 'ground', evidence: 'advice',
    steps: ['Keep your eyes open and feel your feet on the floor.', 'Say your name, today’s date and where you are.', 'Name five things you can see.', 'Tell yourself: this is a memory, and it is over.'],
    why: 'Trauma services of the NHS and the charity Mind recommend grounding to cope with flashbacks. It helps in the moment. It is not a treatment for the trauma.', sources: [['NHS Tavistock: grounding', 'https://tavistockandportman.ac.uk/wp-content/uploads/2022/07/Grounding-002.pdf'], MIND_PTSD],
    care: 'This is for when you are safe now. If you are in danger, get help first. You do not need to write about the trauma in LifeOS.' },
  { id: 'present', topics: ['ptsd'], title: 'An object from today', when: 'You go somewhere that may bring up memories.', tool: 'present', evidence: 'advice',
    steps: ['Choose a small object that belongs to your life now.', 'Hold it and notice how it feels.', 'Link it to one sentence, such as “I am here, it is over”.', 'Take it with you.'],
    why: 'Mind suggests carrying an object that reminds you of the present.', sources: [MIND_PTSD] },
  // ---------- ocd ----------
  { id: 'delay', topics: ['ocd'], title: 'Delay the compulsion', when: 'You feel you must check, wash, count or repeat.', tool: 'delay', evidence: 'advice',
    steps: ['Start with the compulsion that is easiest to resist.', 'Say: this is an urge. I can wait.', 'Wait a few minutes without doing it and without a substitute.', 'Next time, wait a little longer.'],
    why: 'The best tested treatment for OCD is exposure with response prevention: meeting the fear without doing the compulsion. Delaying is a small first step in that direction. It does not replace the treatment.', sources: [['NHS Borders: OCD', 'https://nhsborders.scot.nhs.uk/media/372211/ocd.pdf'], ['Get Self Help: OCD', 'https://getselfhelp.co.uk/ocd.htm']],
    care: 'The waiting can feel very uncomfortable. It is best to do this with a therapist, above all if your OCD is strong.' },
  { id: 'reassure', topics: ['ocd'], title: 'Ask less for reassurance', when: 'You ask others again and again if everything is all right.', tool: 'reassure', evidence: 'advice',
    steps: ['Notice the question before you ask it.', 'Agree on a sentence with someone close to you.', 'They answer with that sentence, not with “yes, it is fine”.', 'Accept that a little doubt stays.'],
    why: 'NHS self-help for OCD has its own part on reducing reassurance. It calms you for a short time, but it keeps the OCD going.', sources: [['NHS Wales: OCD self-help guide', 'https://cavuhb.nhs.wales/files/obsessive-compulsive-disorder/ocd-self-help-guide/'], ['Cambridge: self-help for OCD', 'https://cambridge.org/core/services/aop-cambridge-core/content/view/1E1C281B7BBFE34A3E8ED02F300C41BD/9781911623755c10_121-130.pdf/what_can_the_person_with_ocd_do_to_help_themselves.pdf']], care: 'This also counts for the AI coach. Do not ask it the same worry again and again.' },
  // ---------- dyslexia ----------
  { id: 'listen', topics: ['dyslexia'], title: 'Let the text be read aloud', when: 'A text is long, or reading is tiring.', tool: 'listen', evidence: 'studies',
    steps: ['Copy the text.', 'Paste it below and press “Read aloud”.', 'Read along with your eyes if that helps.', 'Stop after each part and say what it was about.'],
    why: 'A review of 22 studies found that students with reading difficulties understood texts somewhat better when they were read aloud. Adults at work were not the focus.', sources: [['Wood and others, 2018', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5494021']] },
  { id: 'voice', topics: ['dyslexia'], title: 'Speak instead of typing', when: 'You know what to say, but writing is slow.', tool: 'voice', evidence: 'advice',
    steps: ['Open a text field and tap the microphone on your keyboard.', 'Say one idea at a time.', 'Let a spell checker go over it.', 'Let the text be read aloud to find mistakes.'],
    why: 'The British Dyslexia Association lists speech to text and spell checkers among the useful changes at work.', sources: [BDA] },
  { id: 'adjust', topics: ['dyslexia'], title: 'Ask for small changes at work or school', when: 'Instructions or documents cost you too much time.', tool: 'adjust', evidence: 'advice',
    steps: ['Choose one or two changes that would help most.', 'Examples: spoken and written instructions, more time, key points marked.', 'Change the message below so it fits you.', 'Send it to one person you trust.'],
    why: 'The British Dyslexia Association recommends such changes to employers. You decide whether you want to mention your dyslexia.', sources: [BDA] },
  // ---------- migraine ----------
  { id: 'attack', topics: ['migraine'], title: 'When an attack starts', when: 'You notice the first signs of a migraine.', tool: 'attack', evidence: 'advice',
    steps: ['Stop early. Do not wait until it is unbearable.', 'Take your medicine as you agreed with your doctor.', 'Lie down in a dark, quiet room.', 'Put the screen away. LifeOS can wait.'],
    why: 'The NHS advises rest in a dark room, and taking painkillers as soon as the headache begins.', sources: [NHS_MIG],
    care: 'Call an emergency number for a sudden, extremely strong headache, weakness on one side, trouble speaking or seeing, confusion, a seizure, a high fever with a stiff neck, or a headache after a head injury. See a doctor soon if an attack lasts longer than 72 hours, if aura signs last longer than an hour, or if you are pregnant or have just had a baby.' },
  { id: 'attacks', topics: ['migraine'], title: 'Migraine diary', when: 'You want to find your triggers.', tool: 'attacks', evidence: 'advice',
    steps: ['Enter each attack, even the short ones.', 'Note what was different that day, such as little sleep or a missed meal.', 'Note if you took medicine.', 'Show the list to your doctor after about three months.'],
    why: 'The NHS and the Migraine Trust recommend a diary. A trigger is often a mix of things, so do not look for one single cause.', sources: [NHS_MIG, ['Migraine Trust: manage your migraine', 'https://migrainetrust.org/?p=1436']], care: 'The NHS advises painkillers on no more than 2 days a week, because more can cause extra headaches. Ask your doctor what is right for your medicine.' },
  { id: 'steady', topics: ['migraine'], title: 'Steady days', when: 'Attacks come after irregular days.', tool: 'rhythm', evidence: 'advice',
    steps: ['Get up and go to bed at about the same time.', 'Eat at regular times. Do not skip meals.', 'Drink enough, and keep coffee low and even.', 'Plan a break after stressful hours.'],
    why: 'The NHS and headache specialists advise regular sleep, meals, drinking, movement and less stress.', sources: [NHS_MIG, ['Cleveland Clinic Journal: lifestyle and migraine', 'https://www.ccjm.org/content/86/11/741.full.pdf']] },
  // ---------- chronic pain ----------
  { id: 'pace', topics: ['pain'], title: 'Stop before it hurts more', when: 'You do a lot on good days and pay for it later.', tool: 'pace', evidence: 'advice',
    steps: ['Choose one activity.', 'Note how long it goes well before the pain rises.', 'Do clearly less than that, then take a break.', 'Keep the same amount on good and bad days. Increase it slowly.'],
    why: 'NHS pain services teach this as pacing. It avoids the pattern of too much on one day and nothing on the next. Hospitals use different rules, from half of your time to three quarters of it. LifeOS starts with half.',
    sources: [['NHS West Suffolk: pacing', 'https://www.wsh.nhs.uk/CMS-Documents/Patient-leaflets/PainService/6290-1c-Chronic-pain-self-management-pacing-and-goal-setting.pdf'], ['NHS Sherwood Forest: active with pain', 'https://sfh-tr.nhs.uk/media/km5bsnma/pil202506-05-app-how-to-keep-active-with-persistent-pain.pdf']],
    careFor: { fatigue: 'With ME/CFS, do not increase in fixed steps. Stay inside your energy limit.' } },
  { id: 'gentle', topics: ['pain'], title: 'Gentle movement', when: 'You move less and less because of the pain.', tool: 'gentle', evidence: 'studies', notFor: ['fatigue'],
    steps: ['Choose a movement that you like and that feels safe.', 'Begin with a few minutes.', 'Breathe normally and stay below your limit.', 'Do it regularly, not hard.'],
    why: 'The British guideline body NICE looked at many studies. Exercise reduced pain and improved quality of life for people with chronic pain that has no other clear cause. No type of exercise was clearly better.',
    sources: [['NICE: reasons for the pain guideline', 'https://nice.org.uk/guidance/ng193/chapter/rationale-and-impact']], care: 'Ask your doctor first if the pain is new or has changed, or if you have an injury or another illness.' },
  // ---------- combinations: shown only when the person has all of them ----------
  { id: 'flex', topics: [], all: ['autism', 'adhd'], title: 'A fixed frame with free choice', when: 'You need routine, but the same routine bores you after a week.', tool: 'flex', evidence: 'idea',
    steps: ['Choose one fixed part, such as “after breakfast, 20 minutes”.', 'Keep the time and the place the same.', 'Write two to four things you may do in it.', 'Choose freely each day, or let LifeOS choose.'],
    why: 'Autism often needs a reliable routine, and ADHD often looks for something new. The Cleveland Clinic describes this as a tug-of-war. There is very little research on adults with both. This skill is our own idea from those descriptions, and it has not been tested.', sources: [CLEVELAND, AUDHD_STUDY] },
  { id: 'dose', topics: [], all: ['autism', 'adhd'], title: 'Too much or too little?', when: 'You feel restless and overloaded, and do not know what you need.', tool: 'dose', evidence: 'idea',
    steps: ['Stop for a moment and notice sound, light and people around you.', 'Ask: is it too much for me, or too little?', 'Too much: take something away, such as sound or light.', 'Too little: add one thing you control, such as music or something for your hands.'],
    why: 'The American Psychiatric Association writes that people with ADHD may look for stimulation, while autistic people may be overstimulated easily. With both, it can change quickly. The steps are our own idea and have not been tested.', sources: [APA_AUDHD],
    care: 'If you are not sure, start with less. A short quiet break rarely makes it worse.' },
  { id: 'bridge', topics: [], all: ['autism', 'adhd'], title: 'A bridge to the next task', when: 'You are deep in something and have to stop.', tool: 'bridge', evidence: 'idea',
    steps: ['Set a warning 5 minutes before the end.', 'Write one sentence about where you stopped.', 'Write the very first step for next time.', 'Take a short break before the new task.'],
    why: 'The Child Mind Institute describes that autistic children can find it hard to move their attention from one task to another, and that wishing for order and acting on impulse can pull against each other. The steps are our own idea for adults and have not been tested.', sources: [['Child Mind Institute: what is AuDHD?', 'https://childmind.org/article/what-is-audhd/']] },
  { id: 'adapt', topics: [], all: ['autism', 'ptsd'], title: 'Ask for therapy that fits autism', when: 'You look for help with trauma, or your therapy does not fit you.', tool: 'adapt', evidence: 'advice',
    steps: ['Think about what makes talking easier for you.', 'Examples: written questions, a quiet room, clear plans, more time.', 'Change the message below so it fits you.', 'Send it before the next appointment.'],
    why: 'The National Autistic Society writes that nobody knows yet how well PTSD treatments work for autistic people, and that they should be adapted, for example in language and sensory needs. A 2025 analysis suggests that PTSD is often overlooked in autistic people.', sources: [NAS_PTSD, ['UCL: PTSD in autistic people, 2025', 'https://www.ucl.ac.uk/news/2025/oct/ptsd-often-overlooked-autistic-people-and-needs-better-diagnosis-new-analysis-finds']] },
  // ---------- borderline and other personality disorders ----------
  { id: 'stop', topics: ['bpd', 'pd'], title: 'Stop, step back, look', when: 'A feeling is so strong that you want to act right now.', tool: 'stop', evidence: 'advice',
    steps: ['Stop. Do not write, call or leave yet.', 'Take one step back and breathe out.', 'Look: what happened, and what do I feel?', 'Then do the one thing that you will still find right tomorrow.'],
    why: 'This comes from dialectical behaviour therapy (DBT). A Cochrane review of 75 studies found that talking therapies reduced borderline symptoms more than usual treatment, and DBT was among the most studied. That was the whole therapy, not this one step.', sources: [COCHRANE_BPD, MIND_PD] },
  { id: 'opposite', topics: ['bpd', 'pd'], title: 'Do the opposite of the urge', when: 'Shame or sadness makes you want to hide.', tool: 'opposite', evidence: 'studies',
    steps: ['Name the feeling and what it wants you to do.', 'Ask: does the feeling fit what really happened?', 'If not, do gently the opposite, such as looking up instead of hiding.', 'Stay with it for some minutes.'],
    why: 'In a small test with 16 people with borderline, this made sadness, guilt and shame weaker. For fear and anger it made no clear difference. So use it first for sadness and shame.', sources: [['Opposite action study, 2019', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6467696']],
    care: 'If the feeling fits, because someone hurts you or you are in danger, listen to it. Protect yourself and get help.' },
  { id: 'facts', topics: ['bpd', 'pd'], notFor: ['ocd'], title: 'Check the facts', when: 'You are sure that someone rejects you or is against you.', tool: 'facts', evidence: 'advice',
    steps: ['Write only what a camera would have seen.', 'Write what you think it means.', 'Write one other possible reason.', 'Decide what to do after that, not before.'],
    why: 'Checking the facts is a DBT skill. You look at whether your feeling fits the situation. We found no separate study of this step alone.', sources: [['SonderMind: DBT skills for borderline', 'https://www.sondermind.com/resources/articles-and-content/dbt-for-bpd/'], COCHRANE_BPD],
    care: 'If someone really treats you badly, this is not about explaining it away.' },
  { id: 'box', topics: ['bpd', 'pd', 'ptsd'], title: 'Pack a self-care box', when: 'You want to be ready for a hard moment.', tool: 'box', evidence: 'advice',
    steps: ['Take a box or a bag.', 'Put in things that comfort you: a soft blanket, music, photos, tea.', 'Add one kind sentence to yourself.', 'Put it where you find it quickly.'],
    why: 'The charity Mind suggests a self-care box for borderline and after trauma. It can also be a folder on your phone.', sources: [MIND_BPD, MIND_TRAUMA] },
  { id: 'crisis', topics: ['bpd', 'pd', 'bipolar'], title: 'My plan for a crisis', when: 'You are well now and want to prepare.', tool: 'crisis', evidence: 'advice',
    steps: ['Write your warning signs.', 'Write what helps you then, and a place where you feel safe.', 'Write whom you call: a person, your treatment team, a helpline.', 'Show the plan to someone you trust.'],
    why: 'Mind writes that the guideline body NICE recommends a crisis plan for everyone with borderline. Mind suggests one for other personality disorders and for mania too.', sources: [MIND_BPD, MIND_PD, MIND_MANIA], care: 'If you are in danger now, do not write a plan first. Call 144, or 143 to talk to someone.' },
  { id: 'asking', topics: ['bpd', 'pd'], title: 'Ask clearly for one thing', when: 'You need something from someone and fear a fight or a no.', tool: 'asking', evidence: 'advice',
    steps: ['Say what happened, without blame.', 'Say how you feel.', 'Ask for one clear thing.', 'Accept that the other person may say no.'],
    why: 'DBT has its own part about relationships. South Australia’s health service also lists asking instead of demanding as something that helps people with borderline.', sources: [['SA Health: coping with borderline', 'https://www.sahealth.sa.gov.au/wps/wcm/connect/public+content/sa+health+internet/conditions/mental+health+and+mental+illness/borderline+personality+disorder/coping+with+borderline+personality+disorder']] },
  { id: 'enough', topics: ['pd'], title: 'Good enough is enough', when: 'You cannot finish because it is not perfect yet.', tool: 'enough', evidence: 'advice',
    steps: ['Ask: how important is this, really?', 'Choose a time that fits the importance.', 'Stop when the time is over, even if it is not perfect.', 'Notice what really happens afterwards.'],
    why: 'Therapists use this for obsessive-compulsive personality disorder, which is mainly about perfection and control. A 2023 review says that no treatment for it is well proven yet.', sources: [OCPD],
    careFor: { ocd: 'If you also have OCD, try this with your therapist.' } },
  { id: 'coin', topics: ['pd'], title: 'Decide small things quickly', when: 'Small decisions take you a very long time.', tool: 'coin', evidence: 'advice',
    steps: ['Ask: does this still matter in a week?', 'If not, write down the options.', 'Let chance decide.', 'Do it, without asking anyone again.'],
    why: 'The same review names this for small decisions, for example with a coin. Save your research for decisions that matter.', sources: [OCPD], care: 'Only for small things, not for health, money, work or relationships.' },
  // ---------- bipolar, more ----------
  { id: 'less', topics: ['bipolar'], title: 'Going up: less of everything', when: 'You feel faster, louder and need less sleep.', tool: 'less', evidence: 'advice',
    steps: ['Avoid loud, bright and busy places today.', 'Leave out alcohol and caffeine.', 'Go to bed at your usual time, even if you are not tired.', 'Move big decisions to later, and tell someone you trust.'],
    why: 'Mind recommends these steps for hypomania and mania. Better sleep can keep your mood steadier or make an episode shorter.', sources: [MIND_MANIA], care: 'Contact your treatment team early. Do not drive if you feel sped up. Do not change your medicine on your own.' },
  { id: 'money', topics: ['bipolar'], title: 'Protect your money while you are well', when: 'You spent too much in an earlier high.', tool: 'money', evidence: 'advice',
    steps: ['Choose one person you trust.', 'Agree on an amount from which you talk to them first.', 'Ask your bank which limits are possible for your card.', 'Write the agreement down.'],
    why: 'Mind suggests asking someone you trust to help you limit spending during an episode, and planning it while you are well.', sources: [MIND_MANIA], care: 'Never give your PIN or your password to anyone.' },
  // ---------- trauma, more ----------
  { id: 'night', topics: ['ptsd'], title: 'After a nightmare', when: 'You wake up afraid.', tool: 'night', evidence: 'advice',
    steps: ['Switch on a small light.', 'Tell yourself where you are, and that you are safe now.', 'Touch something soft or familiar.', 'Do something calm before you try to sleep again. You may get up.'],
    why: 'Mind suggests these steps after trauma, and an object next to the bed that brings you back to the present.', sources: [MIND_TRAUMA], care: 'If nightmares come often, tell your doctor or therapist. There is treatment for them.' },
  // ---------- bullying ----------
  { id: 'log', topics: ['bullying'], title: 'Write down what happened', when: 'Someone treats you badly again and again.', tool: 'log', evidence: 'advice',
    steps: ['Write it on the same day: when, where, what.', 'Write who saw it.', 'Write how it affected you.', 'Save messages as screenshots. Do not delete them.'],
    why: 'The Swiss insurer Helsana names a diary as the first step against bullying at work. The British helpline Childline recommends a diary and screenshots too, because they help to show what happened.', sources: [HELSANA, CHILDLINE],
    care: 'Being bullied is not your fault. Write facts, and use initials instead of full names.', careFor: { ptsd: 'Keep it very short. Ask someone to write it with you if memories come up.' } },
  { id: 'tell', topics: ['bullying'], title: 'Tell one person', when: 'You have been carrying it alone.', tool: 'tell', evidence: 'advice',
    steps: ['Choose one person: someone close, a boss, HR, a trainer or a teacher.', 'Send the message below, or read it aloud.', 'Bring your notes.', 'If nothing changes, tell someone else. Go on until someone helps.'],
    why: 'Helsana advises you to react early and to get help inside or outside the company. According to the Swiss magazine Beobachter, a court in Zurich expects people to report bullying to their employer and to remind them of their duty of care. For school, Childline advises telling an adult you trust.', sources: [HELSANA, ['Beobachter: bullying at work', 'https://www.beobachter.ch/arbeit/arbeitsrecht/mobbing-so-wehren-sie-sich-richtig'], ['SECO: bullying at work', 'https://www.seco.admin.ch/de/mobbing-arbeitsplatz'], ['Swiss advice centre for bullying', 'https://www.fachstelle-mobbing.ch/fuer-betroffene'], CHILDLINE],
    care: 'If someone hits or threatens you, call the police on 117.' },
  { id: 'noreply', topics: ['bullying'], title: 'Save it, do not answer', when: 'You get a hurtful message online.', tool: 'noreply', evidence: 'advice',
    steps: ['Do not answer.', 'Take a screenshot with the date and time.', 'Report the message and block the person.', 'Put the phone away and tell someone.'],
    why: 'Childline explains that an answer can make things worse, and that screenshots help to prove what happened.', sources: [CHILDLINE] },
  { id: 'line', topics: ['bullying'], title: 'One clear sentence', when: 'You never know what to say in the moment.', tool: 'line', evidence: 'advice',
    steps: ['Choose one short sentence.', 'Practise it aloud three times.', 'Say it calmly, then walk away.', 'Write down afterwards what happened.'],
    why: 'The government of Victoria in Australia suggests saying “I don’t like that” in a clear voice. If it does not work, tell someone and ask for help.', sources: [['Victoria: I’m being bullied', 'https://www.vic.gov.au/im-being-bullied']], care: 'Only if you feel safe. You do not have to solve this alone, and you do not have to be brave.' },
  // ---------- shared ----------
  { id: 'card', topics: ['autism', 'adhd', 'depression', 'anxiety', 'bipolar', 'ptsd', 'bpd', 'pd', 'bullying', 'dyslexia', 'migraine', 'pain', 'fatigue', 'other'], title: 'Tell people what you need', when: 'Speaking is hard, or others do not understand.', tool: 'card', evidence: 'experience',
    steps: ['Write one short sentence about what is happening.', 'Write one sentence about what you need.', 'Save it as a card in LifeOS.', 'Show the card when you cannot explain.'],
    why: 'In the study of online posts, some autistic people said that asking for changes, such as headphones at work, helped them. NHS adult ADHD services also advise asking for help. For other conditions we found no separate study.', sources: [BURNOUT, NHS_EAST] },
  { id: 'diary', topics: ['autism', 'adhd', 'depression', 'anxiety', 'bipolar', 'ptsd', 'bpd', 'pd', 'pain', 'fatigue', 'other'], notFor: ['ocd'], title: 'Find your patterns', when: 'You do not know why a day was hard.', tool: 'diary', evidence: 'advice',
    steps: ['Check in two or three times a day.', 'On a hard day, note what happened before.', 'Look at your entries after two weeks.', 'Change one thing and watch what happens.'],
    why: 'The National Autistic Society suggests a diary of what happened before, during and after hard moments, because patterns can appear by time, place or event. The NHS and Mind suggest a diary for anxiety, PTSD, bipolar and personality disorders too.', sources: [NAS_MELT, NHS_ANX, MIND_PTSD, MIND_BIP, MIND_PD],
    careFor: { ptsd: 'Note only the situation, not the memory itself.', anxiety: 'Two or three check-ins are enough. Checking all the time can feed anxiety.', bipolar: 'Look at sleep and energy together. Much energy after little sleep can be an early sign.' } },
]

const AUDHD = /au-?a?dh[ds]/i
/** What each condition needs, what LifeOS watches out for, and when to get help. */
export const TOPICS: Record<Topic, { label: string; find?: RegExp; needs: string; help: string }> = {
  autism: { label: 'Autism', find: /autis|asperger|\bASD\b|\bASS\b|au-?a?dh[ds]/i, needs: 'Predictability, less noise and light, clear words, time to recover.', help: 'Get support if you are exhausted for weeks or lose abilities you had before.' },
  adhd: { label: 'ADHD', find: /\bAD(H)?[DS]\b|au-?a?dh[ds]|attention.deficit|aufmerksamkeitsdefizit/i, needs: 'A visible structure, very small steps, reminders, movement.', help: 'Talk to a professional if work, money or relationships suffer.' },
  depression: { label: 'Depression', find: /depress|dysthym/i, needs: 'Tiny goals, contact with people, no pressure. A bad day is not a failure.', help: 'See a doctor if low mood lasts longer than two weeks. Get help at once if you think about ending your life.' },
  anxiety: { label: 'Anxiety', find: /anxi|angst(?!lich)|panik|panic|phobi/i, needs: 'A fixed place for worries, and small steps towards what you avoid.', help: 'Talk to a professional if fear decides what you can do.' },
  bipolar: { label: 'Bipolar disorder', find: /bipolar|manic|manisch/i, needs: 'Regular sleep and rhythm. Early signs matter in both directions, high and low.', help: 'Contact your treatment team early if you need much less sleep and still feel full of energy, or if you feel very low.' },
  ptsd: { label: 'Trauma and PTSD', find: /ptsd|\bPTBS\b|post.?trauma|trauma/i, needs: 'Safety, control and the here and now. LifeOS never asks what happened.', help: 'There are good treatments for trauma. Ask for a therapist who specialises in it.' },
  bpd: { label: 'Borderline', find: /borderline|\b(e?bpd|eupd|bps)\b|emotional(ly)?.{0,2}.?(instabil|unstable)/i, needs: 'Time between the feeling and the act, clear words, people who stay reliable. Strong feelings are not a bad character.', help: 'Therapy helps many people with borderline, for example DBT. If you think about hurting yourself or ending your life, call 143 or 144 now. You do not have to wait until it is “bad enough”.' },
  pd: { label: 'Other personality disorders', find: /personality.?dis|pers(ö|oe)nlichkeits?.{0,3}st(ö|oe)r|narziss|narciss|\bOCPD\b|\bAvPD\b/i, needs: 'These disorders differ a lot. If you strive for perfection, look at “Good enough is enough”. If you avoid people out of fear, search for “Fear ladder” too.', help: 'Only a professional can diagnose this. Ask for a therapist with experience in personality disorders. In a crisis, call 143 or 144.' },
  bullying: { label: 'Bullying', find: /bull(y|ied)|mobb|gemobbt/i, needs: 'People on your side, notes about what happened, and an end to it. It is not your fault.', help: 'In Switzerland, the advice centre fachstelle-mobbing.ch helps with bullying at work. Young people can call 147, day and night. Call 143 if you cannot go on.' },
  ocd: { label: 'OCD', find: /\bOCD\b|zwang(?!haft)|obsessive(?!.compulsive.personality)/i, needs: 'Room for uncertainty. LifeOS does not suggest a diary to you, because tracking can become a compulsion.', help: 'Ask for therapy with exposure and response prevention. Self-help alone is often not enough.' },
  dyslexia: { label: 'Dyslexia', find: /dyslex|legasthen|lese.?rechtschreib|\bLRS\b/i, needs: 'Listening instead of reading, speaking instead of typing, more time.', help: 'Your school or employer may have to offer support. Ask what is possible.' },
  migraine: { label: 'Migraine', find: /migr[aä]/i, needs: 'Steady days, early rest in an attack, little screen time.', help: 'See a doctor if attacks come more than once a week or are hard to control.' },
  pain: { label: 'Chronic pain', find: /chronic pain|chronische.{0,3} schmerz|fibromyalg|schmerzst/i, needs: 'Even amounts of activity, breaks before the pain rises.', help: 'See a doctor if the pain is new, changes or wakes you at night.' },
  fatigue: { label: 'ME/CFS and exhaustion', find: /\bCFS\b|myalgi|chronic fatigue|fatigue|long.?covid|ersch[oö]pfungssyndrom/i, needs: 'Staying inside your energy limit. LifeOS leaves out all movement skills for you.', help: 'See a doctor if you get worse after effort.' },
  other: { label: 'Other', needs: 'LifeOS has no researched skills for this condition yet. You see only skills that are general.', help: 'Ask your doctor or therapist which everyday skills fit you.' },
}
const known = (d: string) => { const l = (Object.keys(TOPICS) as Topic[]).filter((t) => TOPICS[t].find?.test(d)); return l.includes('bpd') ? l.filter((t) => t !== 'pd') : l }
/** Entries the person typed that match no researched condition. */
export const unknown = (p?: Pick<Profile, 'diagnoses'>) => (p?.diagnoses ?? []).filter((d) => !known(d).length)
/** Reads the topics from the profile, also from words the person typed, in English or German. */
export const topicsOf = (p?: Pick<Profile, 'diagnoses'>): Topic[] => {
  const hit = new Set((p?.diagnoses ?? []).flatMap(known))
  if (unknown(p).length) hit.add('other')
  return (Object.keys(TOPICS) as Topic[]).filter((t) => hit.has(t))
}
export const emptySkills: SkillData = { saved: [], tries: [], plans: [], energy: [], limit: 10, card: 'I am overloaded and cannot talk well right now. Please give me a quiet place and some time. Thank you.' }
export const score = (d: SkillData | undefined, id: string) => { const t = (d?.tries ?? []).filter((x) => x.id === id); return t.length ? t.reduce((a, x) => a + x.help, 0) / t.length : null }
export const helped = (d?: SkillData) => SKILLS.filter((s) => (score(d, s.id) ?? 0) >= 1)
/** Skills for these topics, without any that another of the person's conditions rules out. */
export const forTopics = (t: Topic[]) => SKILLS.filter((s) => (s.all ? s.all.every((x) => t.includes(x)) : s.topics.some((x) => t.includes(x))) && !s.notFor?.some((x) => t.includes(x)))
export const careFor = (s: Skill, t: Topic[]) => [s.care, ...t.map((x) => s.careFor?.[x])].filter(Boolean) as string[]

/** What to watch when two things come together. `skills` marks the ones that have skills of their own. */
export interface Combo { id: string; all: Topic[]; label: string; note: string; skills?: boolean; find?: RegExp }
export const COMBOS: Combo[] = [
  { id: 'audhd', all: ['autism', 'adhd'], label: 'AuDHD', skills: true, find: AUDHD, note: 'One part of you may need the same routine, another part something new. Both are real, and it is not a lack of will. Little research exists on both together, so test what fits you.' },
  { id: 'autism-trauma', all: ['autism', 'ptsd'], label: 'Autism and trauma', skills: true, note: 'Overload and flashbacks can look alike. For grounding, choose things that feel pleasant to you, not strong smells or tastes that hurt.' },
  { id: 'adhd-bipolar', all: ['adhd', 'bipolar'], label: 'ADHD and bipolar', note: 'Restlessness can come from both. Compare with your own normal. Much less sleep than usual and still full of energy can be an early sign, so tell your treatment team.' },
  { id: 'bpd-trauma', all: ['bpd', 'ptsd'], label: 'Borderline and trauma', note: 'First come back to here and now, then look at the feeling. Work on the trauma itself with a therapist, not alone.' },
  { id: 'bullying-trauma', all: ['bullying', 'ptsd'], label: 'Bullying and trauma', note: 'If the bullying is still going on, your safety comes first. Get someone on your side before you work on old memories.' },
  { id: 'autism-bullying', all: ['autism', 'bullying'], label: 'Autism and bullying', note: 'You do not have to hide who you are so that it stops. If talking is hard, show your notes or your card.' },
  { id: 'low-fear', all: ['depression', 'anxiety'], label: 'Depression and anxiety', note: 'Low mood makes you withdraw, and fear makes you avoid. Start with one tiny step, not with both at once.' },
  { id: 'adhd-fatigue', all: ['adhd', 'fatigue'], label: 'ADHD and exhaustion', note: 'ADHD can push you over your limit without you noticing. Set the end before you begin. LifeOS leaves out the movement skills.' },
]
/** Skills made for one thing come before those that fit many. */
export const broad = (s: Skill) => (s.all ? 0 : s.topics.length > 3 ? 2 : 1)
export const combosOf = (t: Topic[]) => COMBOS.filter((c) => c.all.every((x) => t.includes(x)))
/** Finds skills for any word, also for topics that are not in the person's profile. German words work too. */
export const search = (q: string, own: Topic[]) => {
  const w = q.trim().toLowerCase(), combo = COMBOS.filter((c) => c.find?.test(q) || c.label.toLowerCase() === w), hit = new Set([...known(q), ...combo.flatMap((c) => c.all)])
  const safe = (s: Skill) => !s.notFor?.some((x) => own.includes(x) || hit.has(x))
  if (w.length < 2) return { topics: [] as Topic[], combos: [] as Combo[], list: [] as Skill[] }
  const exact = combo.length > 0 && combo.every((c) => c.label.toLowerCase() === w || c.find)
  return { topics: [...hit], combos: combo, list: SKILLS.filter(safe).map((s) => ({ s, n: s.all && s.all.every((x) => hit.has(x)) ? 4 : s.topics.some((x) => hit.has(x)) ? 3 : s.title.toLowerCase().includes(w) ? 2 : !exact && !hit.size && [s.when, ...s.steps].join(' ').toLowerCase().includes(w) ? 1 : 0 })).filter((x) => x.n).sort((a, b) => b.n - a.n || broad(a.s) - broad(b.s)).map((x) => x.s) }
}

/** Picks one skill that fits the moment and says why. */
export const suggest = (d: Lists, topics: Topic[], data: SkillData | undefined, now: number): { skill: Skill; because: string } | null => {
  const pool = forTopics(topics)
  if (!pool.length) return null
  const t = ymd(now), all = checksOn(d.checks, t), last = all[all.length - 1], sleep = all.filter((c) => c.sleep !== undefined).pop()?.sleep, get = (...ids: string[]) => ids.map((i) => pool.find((s) => s.id === i)).find((s) => s && score(data, s.id) !== 0)
  const due = openTasks(d.tasks).filter((x) => x.due && x.due <= t).length, odd = eventsOn(d.events, addDays(t, 1)).find((e) => e.repeat === 'none' && !e.series)
  const pick = (skill: Skill | undefined, because: string) => (skill ? { skill, because } : null)
  return (topics.includes('bipolar') && last && last.energy >= 8 && sleep !== undefined && sleep < 5.5 ? { skill: pool.find((s) => s.id === 'signs')!, because: `Energy ${last.energy} of 10 after ${sleep} hours of sleep. For some people this is an early sign.` } : null)
    ?? (last && last.stress >= 7 ? pick(get('overload', 'ground', 'stop', 'breathe', 'pause', 'delay', 'card'), `Your last check-in shows stress ${last.stress} of 10.`) : null)
    ?? (last && last.mood && last.mood <= 2 ? pick(get('activate', 'touch', 'box'), 'Your last check-in shows a low mood.') : null)
    ?? (last && last.energy <= 3 ? pick(get('energy', 'pace', 'activate', 'move', 'unmask'), `Your last check-in shows energy ${last.energy} of 10.`) : null)
    ?? (due >= 3 ? pick(get('split', 'timer'), `${due} tasks are due. One tiny step is enough to begin.`) : null)
    ?? (odd ? pick(get('change'), `Tomorrow has something unusual: ${odd.title}.`) : null)
    ?? (() => { const open = pool.filter((s) => score(data, s.id) !== 0), l = open.length ? open : pool, s = l[Math.floor(now / 864e5) % l.length]; return { skill: s, because: s.when } })()
}
