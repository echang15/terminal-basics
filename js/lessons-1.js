/* Course content, modules 1-3.
   Any value written as B(linux, windows) shows the version for the learner's chosen system.
   Quiz answers: the first one listed is correct (the page shuffles them).
   Text markup: `code`, **bold**. */
(() => {
const TB = globalThis.TB;
const B = (b, p) => ({ b, p });
const L = {
  ls: /(^|[|;&]\s*)(ls|dir|gci|ll|get-childitem)\b/i, cat: /\b(cat|gc|type|get-content|less|more)\b/i,
  pwd: /^(pwd|gl|get-location)\b/i, cd: /^(cd|sl|chdir|set-location)\b/i,
};
const ran = (r, re) => r.code === 0 && re.test(r.cmd);
const at = (sh, p) => sh.str(sh.cwd).toLowerCase() === sh.str(sh.resolve('~' + (p ? '/' + p : ''))).toLowerCase();
const has = (sh, p) => sh.has('~/' + p), text = (sh, p) => sh.text('~/' + p) ?? '';
Object.assign(TB, { B, L, ran, at, inHome: has, homeText: text });

TB.MODULES = [
  { id: 'm1', title: 'First contact', blurb: 'What the terminal is, and how to talk to it.' },
  { id: 'm2', title: 'Files and folders', blurb: 'Find your way around and move things by typing.' },
  { id: 'm3', title: 'Working smarter', blurb: 'Get help, search, and join commands together.' },
  { id: 'm4', title: 'Running programs', blurb: 'Permissions, and your first script.' },
  { id: 'm5', title: 'Your environment', blurb: 'The settings every serious tool relies on.' },
  { id: 'm6', title: 'Real tools', blurb: 'Git, AWS CLI, Claude Code, and a final mission.' },
];
TB.LESSONS = [];
TB.LESSONS.push(
{ m: 'm1', id: 'hello-terminal', title: 'Say hello to the terminal', sum: 'Swap taps for typed words, and run your first command.',
  learn: [
    { h: 'You already give your device commands', t: 'Every tap is an instruction. Tapping the Photos icon means "open my photos". The icon is a picture of a command that somebody else wrote for you.', v: ['pair', 'You tap', 'You type', [['Open the clock', B('`date`', '`Get-Date`')], ['Look in Photos', '`ls Photos`'], ['Read a note', '`cat notes.txt`']]] },
    { h: 'A terminal takes the words directly', t: 'A **terminal** is a window where you type an instruction, press Enter, and read the reply. No icons, no menus. You type one line, the computer answers, and you type the next one.', v: ['term', [['$', 'echo "Hello"'], ['', 'Hello']]] },
    { h: 'The program that answers is called a shell', t: B('The terminal is the window. The **shell** is the program inside it that reads what you type. On Linux the usual shell is called **bash**. On a Mac it is **zsh**, which works almost the same way.', 'The terminal is the window. The **shell** is the program inside it that reads what you type. On Windows, the one to learn is **PowerShell**. You may also hear about Command Prompt (cmd), which is older and can do less.'), v: ['flow', ['You type', 'Terminal window', B('Shell (bash)', 'Shell (PowerShell)'), 'The computer does it']] },
    { h: 'Why bother, when icons exist?', t: 'A screen can only fit so many buttons. Typed commands have no such limit. They can be saved, repeated, shared in a message, and joined together. That is why tools for developers and cloud services often start here.', v: ['tip', 'The terminal on this page is a simulation. You cannot break your computer from here, so try anything you like.'] },
  ],
  watch: [
    { say: '`echo` repeats back whatever you give it. It is the simplest way to see a command work.', type: 'echo "Hello, computer"' },
    { say: 'Now ask a question. `whoami` asks which user you are signed in as.', type: 'whoami' },
    { say: 'One more. This asks the computer for the date and time.', type: B('date', 'Get-Date') },
  ],
  tasks: [
    { do: 'Type `echo "Hello"` and press Enter.', hint: 'Type the whole thing, quotes included, then press the Enter or Return key.', sol: ['echo "Hello"'], ok: r => ran(r, /^(echo|write-output)\s+\S/i) },
    { do: 'Ask the computer who you are signed in as.', hint: 'It is one word made of three: who am I.', sol: ['whoami'], ok: r => ran(r, /^whoami/i) },
    { do: 'Ask for the date and time.', hint: B('The command is `date`.', 'The command is `Get-Date`. The dash matters.'), sol: [B('date', 'Get-Date')], ok: r => ran(r, /^(date|get-date)/i) },
    { do: 'Make the computer say your own name.', hint: 'Use `echo` again, with your name in quotes.', sol: ['echo "Sam"'], ok: r => ran(r, /^(echo|write-output)\s+\S/i) && !/hello/i.test(r.cmd) },
  ],
  quiz: [
    { q: 'What does the shell do?', a: ['Reads what you type and runs it', 'Draws the icons on your screen', 'Protects your computer from viruses'], why: 'The terminal is the window. The shell is the program inside it that understands commands.' },
    { q: 'You typed a command but nothing has happened. What did you probably forget?', a: ['To press Enter', 'To double-click it', 'To save the file'], why: 'Nothing runs until you press Enter. Until then you can still edit the line.' },
  ],
  real: B('On Ubuntu and many other Linux desktops, press Ctrl + Alt + T. On a Mac, press Command + Space, type "Terminal" and press Return. Try `whoami`.', 'Click Start, type "Terminal" (or "PowerShell" on Windows 10) and press Enter. Try `whoami`.'),
  keys: [['echo "text"', 'say something back'], ['whoami', 'which user am I?'], [B('date', 'Get-Date'), 'date and time']] },

{ m: 'm1', id: 'command-anatomy', title: 'How a command is built', sum: 'Read the prompt, and split any command into its parts.',
  learn: [
    { h: 'The prompt means "your turn"', t: B('Before every command you see a short line ending in `$`. That is the **prompt**. It tells you who you are, which computer this is, and which folder you are in. You never type the `$` yourself.', 'Before every command you see a line ending in `>`. That is the **prompt**. It tells you which folder you are in. You never type the `PS` or the `>` yourself.'), v: B(['parts', [['you', 'who', 'your user name'], ['@practice', 'computer', 'the name of this machine'], [':~', 'where', 'your folder. ~ means home'], ['$', 'ready', 'type after this']]], ['parts', [['PS', 'shell', 'short for PowerShell'], ['C:\\Users\\you', 'where', 'the folder you are in'], ['>', 'ready', 'type after this']]]) },
    { h: 'Commands are small sentences', t: B('First comes the **command**: the verb. Then **options**, which change how it behaves and start with a dash. Then **arguments**, the things it should act on.', 'First comes the **command**: the verb. Then **arguments**, the things it should act on. **Options** (PowerShell calls them parameters) start with a dash and change how it behaves.'), v: B(['parts', [['ls', 'command', 'list things'], ['-l', 'option', 'with long details'], ['Photos', 'argument', 'in this folder']]], ['parts', [['Get-ChildItem', 'command', 'list things'], ['Photos', 'argument', 'in this folder'], ['-Name', 'option', 'names only']]]) },
    { h: 'Spaces separate the parts', t: B('`ls-l` is one unknown word. `ls -l` is a command and an option. Capitals count too: on Linux, `LS` and `ls` are different.', '`cdPhotos` is one unknown word. `cd Photos` is a command and an argument. Capitals do not matter in PowerShell, so `get-date` works as well as `Get-Date`.'), v: ['term', B([['$', 'ls-l'], ['!', 'ls-l: command not found'], ['$', 'ls -l'], ['', '(works)']], [['>', 'cdPhotos'], ['!', "The term 'cdPhotos' is not recognized"], ['>', 'cd Photos'], ['', '(works)']])] },
    { h: B('Use quotes when a name has spaces', 'Verb-Noun names, and short nicknames'), t: B('Without quotes, `My Trip` looks like two separate arguments. Wrap it in quotes and it stays in one piece: `"My Trip"`.', 'PowerShell commands are named Verb-Noun, such as `Get-Date` or `Get-ChildItem`. The common ones have nicknames called **aliases**: `ls` is short for `Get-ChildItem`. Use quotes around names that contain spaces: `"My Trip"`.'), v: ['pair', 'You type', 'The shell sees', [['`echo one two`', 'two arguments'], ['`echo "one two"`', 'one argument']]] },
  ],
  watch: [
    { say: 'Just the command, with nothing else. `ls` lists what is in the folder you are in.', type: 'ls' },
    { say: 'Add an argument and it looks somewhere else instead.', type: 'ls Photos' },
    { say: B('Add an option and the same list comes back with sizes and dates.', 'Add an option and you get names only.'), type: B('ls -l Photos', 'ls Photos -Name') },
    { say: 'Forget the space and the shell looks for a command with that whole name. It complains, and nothing bad happens.', type: B('ls-l', 'lsPhotos') },
  ],
  tasks: [
    { do: 'List what is in the current folder.', hint: 'The command is two letters: `ls`.', sol: ['ls'], ok: r => ran(r, L.ls) },
    { do: 'List what is in the `Photos` folder, using an argument.', hint: 'Command, space, folder name.', sol: ['ls Photos'], ok: (r, sh) => ran(r, L.ls) && /photos/i.test(r.cmd) },
    { do: B('List `Photos` again with the `-l` option for long details.', 'List `Photos` again with the `-Name` option for names only.'), hint: B('`ls -l Photos`. Mind both spaces.', '`ls Photos -Name`. Mind both spaces.'), sol: [B('ls -l Photos', 'ls Photos -Name')], ok: r => ran(r, L.ls) && /photos/i.test(r.cmd) && /\s-\w*(l|na)/i.test(r.cmd) },
    { do: 'Use `echo` to print two words as one quoted argument.', hint: 'Like this: `echo "good morning"`', sol: ['echo "good morning"'], ok: r => ran(r, /^(echo|write-output)\s+(["']).*\s.*\2/i) },
  ],
  quiz: [
    { q: B('In `ls -l Music`, what is `-l`?', 'In `Get-ChildItem Music -Name`, what is `-Name`?'), a: ['An option that changes how the command behaves', 'The folder to look in', 'A mistake'], why: 'Options start with a dash and adjust the command.' },
    { q: B('A guide says to run `$ whoami`. What do you type?', 'A guide shows `PS C:\\> whoami`. What do you type?'), a: ['`whoami`', B('`$ whoami`', '`PS C:\\> whoami`'), B('`$whoami`', '`> whoami`')], why: 'The first part is the prompt. Guides include it to show that a command follows.' },
  ],
  real: B('Look at your own prompt. Can you find your user name and the folder you are in?', 'Look at your own prompt. Which folder does it say you are in?'),
  keys: [['command option argument', 'the usual shape'], ['"two words"', 'quotes keep words together'], [B('$', '>'), 'the prompt, never typed']] },

{ m: 'm1', id: 'keys-and-mistakes', title: 'Mistakes, shortcuts and stopping', sum: 'Read errors calmly, and let the keyboard do the typing.',
  learn: [
    { h: 'An error is just a reply', t: 'When a command fails, the shell prints a message and gives you a new prompt. Usually nothing was changed. Read the message slowly: most name the exact word that caused trouble.', v: ['term', B([['$', 'lss'], ['!', 'lss: command not found']], [['>', 'lss'], ['!', "lss: The term 'lss' is not recognized as a name of a cmdlet..."]])] },
    { h: 'Up arrow brings back old commands', t: 'Press the **Up arrow** to see your last command. Press it again to go further back. Fix the typo, press Enter, done. There is no need to retype a long line.', v: ['keys', [['↑', 'previous command'], ['↓', 'next command'], ['←  →', 'move along the line']]] },
    { h: 'Tab finishes words for you', t: 'Type the first few letters of a file or command and press **Tab**. The shell fills in the rest. This saves typing and also prevents spelling mistakes, because it only offers names that exist.', v: ['keys', [['Tab', B('`cd Pho` becomes `cd Photos/`', '`cd Pho` becomes `cd .\\Photos`')]]] },
    { h: 'Ctrl + C means stop', t: 'Some commands keep going until you tell them to stop. Hold **Ctrl** and press **C**. You get your prompt back. On a Mac it is also Control + C, not Command + C.', v: ['keys', [['Ctrl + C', 'stop what is running'], [B('Ctrl + L', 'cls'), 'clear the screen']]] },
  ],
  watch: [
    { say: 'A typo. Read the message: it names the word it did not understand.', type: 'whoamii' },
    { say: B('`ping` checks whether another computer answers. It would go on forever, so we press Ctrl + C to stop it.', '`ping -t` keeps checking whether another computer answers. It would go on forever, so we press Ctrl + C to stop it.'), type: B('ping example.com', 'ping -t example.com'), stop: 3 },
    { say: 'The shell remembers everything you typed.', type: 'history' },
    { say: 'And this wipes the screen clean. Your files are not touched.', type: 'clear' },
  ],
  tasks: [
    { do: 'Make a mistake on purpose: type any nonsense word and press Enter.', hint: 'Try `banana`.', sol: ['banana'], ok: r => r.code !== 0 && !r.int },
    { do: B('Start `ping example.com`, then stop it with Ctrl + C (or the Ctrl+C button).', 'Start `ping -t example.com`, then stop it with Ctrl + C (or the Ctrl+C button).'), hint: 'Run it, wait for a reply or two, then press Ctrl and C together.', sol: [{ type: B('ping example.com', 'ping -t example.com'), stop: 2 }], ok: r => r.int && /^ping/i.test(r.cmd) },
    { do: 'List the `Documents` folder. Type `ls Doc`, then press Tab to finish the word.', hint: 'Type `ls Doc`, press the Tab key (or the Tab button), then Enter.', sol: ['ls Documents'], ok: r => ran(r, L.ls) && /documents/i.test(r.cmd) },
    { do: 'Press the Up arrow to bring back that command, and run it again.', hint: 'Up arrow once, then Enter.', sol: ['ls Documents'], ok: (r, sh) => ran(r, L.ls) && sh.hist.at(-1) === sh.hist.at(-2) },
    { do: 'Clear the screen.', hint: 'The command is `clear`.', sol: ['clear'], ok: r => ran(r, /^(clear|cls|clear-host)/i) },
  ],
  quiz: [
    { q: 'A command has been running for a minute and you want your prompt back. What do you press?', a: ['Ctrl + C', 'Escape five times', 'The power button'], why: 'Ctrl + C interrupts whatever is running in the terminal.' },
    { q: 'You pressed Tab and nothing happened. What is the most likely reason?', a: ['Nothing starts with those letters, or several things do', 'Tab is broken', 'You need to install Tab'], why: 'If several names match, add another letter or press Tab again. If none match, you may be in the wrong folder.' },
  ],
  real: 'Type a nonsense word in your real terminal and read the reply. Then press the Up arrow to bring it back.',
  keys: [['Up arrow', 'last command again'], ['Tab', 'finish the word'], ['Ctrl + C', 'stop'], ['clear', 'clean screen']] },

/* ---------------- module 2 ---------------- */
{ m: 'm2', id: 'where-am-i', title: 'Where am I?', sum: 'Folders are places, and you are always standing in one.',
  learn: [
    { h: 'On a tablet, files hide inside apps', t: 'You open Photos and your pictures are there. You rarely see where they are kept. Underneath, every picture is a **file**, and files live in **folders** (also called directories).', v: ['pair', 'On a tablet', 'Underneath', [['The Photos app', 'a folder called `Photos`'], ['One picture', 'a file called `beach.jpg`'], ['An album', 'a folder inside a folder']]] },
    { h: 'Folders sit inside folders, like a tree', t: B('Everything starts at one folder called the **root**, written `/`. Your own folder, called **home**, is `/home/you`. On a Mac it is `/Users/you`.', 'Everything on your main drive starts at `C:\\`. Your own folder, called **home**, is `C:\\Users\\you`.'), v: ['tree', B('/\n└── home\n    └── you            ← home, written ~\n        ├── Documents\n        ├── Downloads\n        ├── Photos\n        │   └── beach.jpg\n        └── notes.txt', 'C:\\\n└── Users\n    └── you            ← home, written ~\n        ├── Documents\n        ├── Downloads\n        ├── Photos\n        │   └── beach.jpg\n        └── notes.txt')] },
    { h: 'You are always somewhere', t: 'The terminal is always "standing" in one folder: the **current folder**, or working directory. Commands act there unless you say otherwise. `pwd` prints where you are. The letters stand for "print working directory".', v: ['term', B([['$', 'pwd'], ['', '/home/you']], [['>', 'pwd'], ['', 'Path'], ['', '----'], ['', 'C:\\Users\\you']])] },
    { h: 'A path is an address', t: B('`/home/you/Photos/beach.jpg` reads left to right, from the biggest place to the smallest. Slashes separate each step.', '`C:\\Users\\you\\Photos\\beach.jpg` reads left to right, from the biggest place to the smallest. Backslashes separate each step.'), v: ['parts', B([['/home', 'folder', 'everyone\'s homes'], ['/you', 'folder', 'your home'], ['/Photos', 'folder', 'inside your home'], ['/beach.jpg', 'file', 'the picture']], [['C:\\', 'drive', 'the main disk'], ['Users\\you', 'folder', 'your home'], ['\\Photos', 'folder', 'inside your home'], ['\\beach.jpg', 'file', 'the picture']])] },
  ],
  watch: [
    { say: 'First question to ask when lost: where am I?', type: 'pwd' },
    { say: B('Second question: what is around me? Folders are shown in blue here.', 'Second question: what is around me? In the Mode column, a line starting with `d` is a folder (directory).'), type: 'ls' },
    { say: 'You can look inside a folder without going there.', type: 'ls Documents' },
    { say: B('The long listing adds size and date. A line starting with `d` is a directory.', 'You can keep going deeper by adding to the path.'), type: B('ls -l Documents', 'ls Documents\\recipes') },
  ],
  tasks: [
    { do: 'Find out which folder you are in.', hint: 'Print Working Directory, shortened to three letters.', sol: ['pwd'], ok: r => ran(r, L.pwd) },
    { do: 'See what is in this folder.', hint: '`ls`', sol: ['ls'], ok: r => ran(r, L.ls) },
    { do: 'Look inside `Downloads` without leaving home.', hint: '`ls` followed by the folder name.', sol: ['ls Downloads'], ok: (r, sh) => ran(r, L.ls) && /downloads/i.test(r.cmd) && at(sh, '') },
    { do: B('Look inside `recipes`, which is inside `Documents`. Join them with a slash.', 'Look inside `recipes`, which is inside `Documents`. Join them with a backslash.'), hint: B('`ls Documents/recipes`', '`ls Documents\\recipes`'), sol: [B('ls Documents/recipes', 'ls Documents\\recipes')], ok: r => ran(r, L.ls) && /documents[\\/]+recipes/i.test(r.cmd) },
  ],
  quiz: [
    { q: 'What does `pwd` tell you?', a: ['The folder you are in now', 'Your password', 'The power status'], why: 'It stands for "print working directory".' },
    { q: 'What is a path?', a: ['The address of a file or folder', 'A type of file', 'A shortcut key'], why: 'It lists each folder you pass through on the way.' },
  ],
  real: 'Run `pwd` and then `ls` in your real terminal. You should recognise some folders.',
  keys: [['pwd', 'where am I?'], ['ls', 'what is here?'], ['ls Folder', 'what is in there?']] },

{ m: 'm2', id: 'moving-around', title: 'Moving between folders', sum: 'Walk in, back out, and jump straight home.',
  learn: [
    { h: '`cd` is how you walk', t: '`cd` means "change directory". `cd Photos` takes you into the Photos folder. It usually prints nothing. Silence means it worked, and your prompt changes to show the new place.', v: ['term', B([['~$', 'cd Photos'], ['~/Photos$', '']], [['C:\\Users\\you>', 'cd Photos'], ['C:\\Users\\you\\Photos>', '']])] },
    { h: 'Two dots mean "back out"', t: '`cd ..` moves you to the folder that contains this one. Think of the back button on your tablet, except it goes **up** the tree and not back in time.', v: ['pair', 'Symbol', 'Meaning', [['`..`', 'the folder above this one'], ['`.`', 'this folder, right here'], ['`~`', 'your home folder']]] },
    { h: 'Get home from anywhere', t: B('Type `cd` with nothing after it, or `cd ~`. Either one takes you home, however deep you have wandered. `cd -` returns you to the last place you were.', 'Type `cd ~`. It takes you home, however deep you have wandered. (In older Windows PowerShell, `cd` alone does nothing, so get used to adding the `~`.)'), v: ['tip', 'Lost? Type `cd ~` and start again from home.'] },
    { h: 'Directions or a full address', t: B('A **relative** path starts from where you are: `Documents/recipes`. An **absolute** path starts with `/` and works from anywhere: `/home/you/Documents/recipes`.', 'A **relative** path starts from where you are: `Documents\\recipes`. An **absolute** path starts with a drive and works from anywhere: `C:\\Users\\you\\Documents\\recipes`.'), v: ['pair', 'Relative', 'Absolute', [['"second door on the left"', '"12 Park Street"'], [B('`Photos`', '`Photos`'), B('`/home/you/Photos`', '`C:\\Users\\you\\Photos`')], ['depends where you stand', 'same from everywhere']]] },
  ],
  watch: [
    { say: 'Walk into Documents. Watch the prompt change.', type: 'cd Documents' },
    { say: 'Go one level deeper.', type: 'cd recipes' },
    { say: 'Check where that is.', type: 'pwd' },
    { say: 'Back out one level with two dots.', type: 'cd ..' },
    { say: 'You can join steps together. This goes up one, then into Photos.', type: B('cd ../Photos', 'cd ..\\Photos') },
    { say: 'And straight home.', type: 'cd ~' },
  ],
  tasks: [
    { do: 'Go into the `Documents` folder.', hint: '`cd Documents`', sol: ['cd Documents'], ok: (r, sh) => at(sh, 'Documents') },
    { do: 'Now go into `recipes`.', hint: 'You are already in Documents, so just `cd recipes`.', sol: ['cd recipes'], ok: (r, sh) => at(sh, 'Documents/recipes') },
    { do: 'Go back up one folder.', hint: 'Two dots, with a space before them.', sol: ['cd ..'], ok: (r, sh) => at(sh, 'Documents') },
    { do: 'Jump home in one step.', hint: '`cd ~`. The ~ key is often near the top left of the keyboard.', sol: ['cd ~'], ok: (r, sh) => at(sh, '') },
    { do: 'In one single command, go straight to `recipes` from home.', hint: B('Join the folders with a slash: `cd Documents/recipes`', 'Join the folders with a backslash: `cd Documents\\recipes`'), sol: [B('cd Documents/recipes', 'cd Documents\\recipes')], ok: (r, sh) => at(sh, 'Documents/recipes') && L.cd.test(r.cmd) },
  ],
  quiz: [
    { q: 'You ran `cd Photos` and saw no reply. What happened?', a: ['It worked, and you are now in Photos', 'It failed silently', 'You need to press Enter again'], why: 'Many commands say nothing when all is well. The prompt shows your new location.' },
    { q: 'Which of these works from any folder?', a: [B('`cd /home/you/Photos`', '`cd C:\\Users\\you\\Photos`'), '`cd Photos`', B('`cd ./Photos`', '`cd .\\Photos`')], why: 'Absolute paths start from the top, so it does not matter where you are.' },
  ],
  real: 'Walk into your real Downloads folder with `cd Downloads`, look around with `ls`, and come home with `cd ~`.',
  keys: [['cd Folder', 'go in'], ['cd ..', 'go up one'], ['cd ~', 'go home']] },

{ m: 'm2', id: 'making-things', title: 'Making folders and files', sum: 'Create places to work, and put words in them.',
  learn: [
    { h: 'Make a folder', t: B('`mkdir Trips` makes a folder called Trips inside the one you are in. The name is short for "make directory".', '`mkdir Trips` makes a folder called Trips inside the one you are in. The name is short for "make directory". PowerShell replies with a small listing to show what it made.'), v: ['term', B([['$', 'mkdir Trips'], ['$', 'ls'], ['', 'Documents  Downloads  Photos  Trips']], [['>', 'mkdir Trips'], ['', 'Mode     LastWriteTime    Name'], ['', 'd----    ...              Trips']])] },
    { h: 'Make several levels at once', t: B('To make a folder inside a folder that does not exist yet, add `-p` (for "parents"): `mkdir -p Trips/Japan/Tokyo`.', 'PowerShell makes any missing folders along the way: `mkdir Trips\\Japan\\Tokyo` creates all three.'), v: ['tree', 'Trips\n└── Japan\n    └── Tokyo'] },
    { h: 'Make an empty file', t: B('`touch packing.txt` creates an empty file. If the file already exists, `touch` only updates its date.', '`New-Item packing.txt` creates an empty file. The short name for it is `ni`.'), v: ['tip', 'The part after the dot, like `.txt` or `.jpg`, is the **extension**. It hints at what kind of file it is.'] },
    { h: 'Write something in it', t: B('`nano packing.txt` opens a simple editor inside the terminal. In real nano, press Ctrl + O then Enter to save, and Ctrl + X to leave. This practice version has Save and Cancel buttons.', '`notepad packing.txt` opens the file in Notepad. Save it and close the window when you are done. This practice version has Save and Cancel buttons.'), v: ['keys', B([['Ctrl + O', 'save (nano)'], ['Ctrl + X', 'exit (nano)']], [['Ctrl + S', 'save (Notepad)'], ['Alt + F4', 'close the window']])] },
  ],
  watch: [
    { say: 'Make a folder for trips.', type: 'mkdir Trips' },
    { say: 'Go inside.', type: 'cd Trips' },
    { say: 'Create an empty file.', type: B('touch packing.txt', 'New-Item packing.txt') },
    { say: 'Open it, write a line, and save.', type: B('nano packing.txt', 'notepad packing.txt'), in: ['toothbrush\nsocks\ncharger'] },
    { say: 'Check that the words are in there.', type: 'cat packing.txt' },
  ],
  tasks: [
    { do: 'Make a folder called `Projects`.', hint: '`mkdir Projects`', sol: ['mkdir Projects'], ok: (r, sh) => has(sh, 'Projects') },
    { do: 'Go into it.', hint: '`cd Projects`', sol: ['cd Projects'], ok: (r, sh) => at(sh, 'Projects') },
    { do: 'Create an empty file called `ideas.txt`.', hint: B('`touch ideas.txt`', '`New-Item ideas.txt`'), sol: [B('touch ideas.txt', 'New-Item ideas.txt')], ok: (r, sh) => has(sh, 'Projects/ideas.txt') },
    { do: B('Open `ideas.txt` with `nano`, write anything, and save.', 'Open `ideas.txt` with `notepad`, write anything, and save.'), hint: B('`nano ideas.txt`, type in the box, then press Save.', '`notepad ideas.txt`, type in the box, then press Save.'), sol: [{ type: B('nano ideas.txt', 'notepad ideas.txt'), in: ['build a robot'] }], ok: (r, sh) => text(sh, 'Projects/ideas.txt').trim() },
    { do: B('In one command, make `2030/January` (a folder in a folder).', 'In one command, make `2030\\January` (a folder in a folder).'), hint: B('Use the parents option: `mkdir -p 2030/January`', '`mkdir 2030\\January`'), sol: [B('mkdir -p 2030/January', 'mkdir 2030\\January')], ok: (r, sh) => has(sh, 'Projects/2030/January') },
  ],
  quiz: [
    { q: 'Where does `mkdir Music` put the new folder?', a: ['Inside the folder you are in now', 'Always on the desktop', 'Always in your home folder'], why: 'Commands act on the current folder unless you give a longer path.' },
    { q: 'You want a folder called `My Trip`. Which one is right?', a: ['`mkdir "My Trip"`', B('`mkdir My Trip`', '`mkdir (My Trip)`'), '`mkdir My/Trip`'], why: 'Quotes keep the two words together as one name.' },
  ],
  real: B('Make a real folder with `mkdir terminal-practice`, then find it in your file manager. It is the same folder.', 'Make a real folder with `mkdir terminal-practice`, then find it in File Explorer. It is the same folder.'),
  keys: [['mkdir Name', 'new folder'], [B('touch file.txt', 'New-Item file.txt'), 'new empty file'], [B('nano file.txt', 'notepad file.txt'), 'edit a file']] },

{ m: 'm2', id: 'reading-files', title: 'Reading files', sum: 'Peek at a whole file, or just the start or end.',
  learn: [
    { h: '`cat` shows the whole file', t: B('`cat notes.txt` prints the file on your screen. The name comes from "concatenate", because it can also join several files. It only reads, so it cannot damage anything.', '`cat notes.txt` prints the file on your screen. Its full name in PowerShell is `Get-Content`. It only reads, so it cannot damage anything.'), v: ['term', [['$', 'cat notes.txt'], ['', 'Buy milk'], ['', 'Call the dentist']]] },
    { h: 'Long file? Look at one end', t: B('`head` shows the first 10 lines and `tail` the last 10. Choose how many with `-n`: `tail -n 3 diary.txt`.', 'Add `-TotalCount 3` to see the first three lines, or `-Tail 3` for the last three: `Get-Content diary.txt -Tail 3`.'), v: ['pair', 'You want', 'You type', B([['the first 3 lines', '`head -n 3 file`'], ['the last 3 lines', '`tail -n 3 file`']], [['the first 3 lines', '`cat file -TotalCount 3`'], ['the last 3 lines', '`cat file -Tail 3`']])] },
    { h: 'Page through it like a book', t: B('`less diary.txt` fills the screen and waits. Space goes to the next page and **q** quits. If you ever seem stuck in a screen of text, try **q** first.', '`more diary.txt` shows one page and waits. Space goes to the next page and **q** quits. If you ever seem stuck in a screen of text, try **q** first.'), v: ['keys', [['Space', 'next page'], ['q', 'quit']]] },
    { h: 'Not every file is text', t: 'Photos, music and apps are stored as raw data. If you `cat` a picture, you get a splash of odd symbols. That is normal and harmless. Text files are the ones that make sense here: `.txt`, `.csv`, `.md`, `.json`, and code.', v: ['tip', B('The end of a **log file** holds the newest events, so `tail` is what people reach for when something breaks.', 'The end of a **log file** holds the newest events, so `-Tail` is what people reach for when something breaks.')] },
  ],
  setup: sh => sh.seed('~/diary.txt', Array.from({ length: 14 }, (_, i) => `Day ${i + 1}: ${['learned pwd', 'got lost', 'found home again', 'made a folder', 'made ten folders', 'read a file', 'took a break'][i % 7]}`).join('\n') + '\n'),
  watch: [
    { say: 'Print a short file.', type: 'cat notes.txt' },
    { say: 'This diary has 14 lines. Look at the first three only.', type: B('head -n 3 diary.txt', 'cat diary.txt -TotalCount 3') },
    { say: 'And the last two.', type: B('tail -n 2 diary.txt', 'cat diary.txt -Tail 2') },
    { say: 'Open it as pages, then press q to leave.', type: B('less diary.txt', 'more diary.txt'), in: ['q'] },
    { say: 'A picture is not text, so this looks like noise. No harm done.', type: B('cat Photos/beach.jpg', 'cat Photos\\beach.jpg') },
  ],
  tasks: [
    { do: 'Show everything in `todo.txt`.', hint: '`cat todo.txt`', sol: ['cat todo.txt'], ok: r => ran(r, L.cat) && /todo\.txt/i.test(r.cmd) },
    { do: 'Show only the first 5 lines of `diary.txt`.', hint: B('`head -n 5 diary.txt`', '`cat diary.txt -TotalCount 5`'), sol: [B('head -n 5 diary.txt', 'cat diary.txt -TotalCount 5')], ok: r => r.code === 0 && /^Day 1:/.test(r.out) && /Day 5:/.test(r.out) && !/Day 6:/.test(r.out) },
    { do: 'Show only the last line of `diary.txt`.', hint: B('`tail -n 1 diary.txt`', '`cat diary.txt -Tail 1`'), sol: [B('tail -n 1 diary.txt', 'cat diary.txt -Tail 1')], ok: r => r.code === 0 && /^Day 14:.*\n$/.test(r.out) },
    { do: B('Read `Documents/letter.txt` without leaving home.', 'Read `Documents\\letter.txt` without leaving home.'), hint: 'Use the path as the argument to `cat`.', sol: [B('cat Documents/letter.txt', 'cat Documents\\letter.txt')], ok: (r, sh) => /Dear Grandma/.test(r.out) && at(sh, '') },
    { do: B('Open `diary.txt` with `less`, then press q to leave.', 'Open `diary.txt` with `more`, then press q to leave.'), hint: B('`less diary.txt`, then the q key.', '`more diary.txt`, then the q key.'), sol: [{ type: B('less diary.txt', 'more diary.txt'), in: ['q'] }], ok: r => /^(less|more)\s/i.test(r.cmd) && r.code === 0 },
  ],
  quiz: [
    { q: 'You are in a full screen of text and typing does nothing useful. What should you try?', a: ['Press q', 'Press Enter many times', 'Restart the computer'], why: 'You are probably in a pager such as less. q quits it.' },
    { q: 'An app broke a minute ago. Which part of its log file do you look at first?', a: ['The end', 'The beginning', 'The middle'], why: 'New lines are added at the bottom.' },
  ],
  real: B('Find a text file on your computer and `cat` it. If you have none, run `cat /etc/hosts`, which only shows a small settings file.', 'Find a text file on your computer and `cat` it. If you have none, run `cat C:\\Windows\\System32\\drivers\\etc\\hosts`, which only shows a small settings file.'),
  keys: [['cat file', 'show it all'], [B('head -n 3 file', 'cat file -TotalCount 3'), 'the start'], [B('tail -n 3 file', 'cat file -Tail 3'), 'the end'], [B('less file', 'more file'), 'page through, q quits']] },

{ m: 'm2', id: 'copy-move-delete', title: 'Copy, move, rename, delete', sum: 'Tidy up, and learn the one command to respect.',
  learn: [
    { h: 'Copy: from, then to', t: '`cp` makes a copy. First say **what**, then **where**. `cp notes.txt backup.txt` leaves you with two files.', v: ['parts', [['cp', 'command', 'copy'], ['notes.txt', 'from', 'the original'], ['Documents', 'to', 'a folder, or a new name']]] },
    { h: 'Move and rename are the same thing', t: B('`mv` moves a file. If the destination is a folder, the file goes in it. If it is a new name, the file is renamed. There is no separate rename command.', '`mv` moves a file. If the destination is a folder, the file goes in it. If it is a new name, the file is renamed. You can also use `Rename-Item`.'), v: ['pair', 'You type', 'What happens', [['`mv a.txt Documents`', 'a.txt goes into Documents'], ['`mv a.txt b.txt`', 'a.txt is now called b.txt']]] },
    { h: 'Folders need one extra word', t: B('To copy a folder and all it holds, add `-r` for "recursive", which means "and everything inside": `cp -r Photos PhotosBackup`.', 'To copy a folder and all it holds, add `-Recurse`, which means "and everything inside": `cp Photos PhotosBackup -Recurse`.'), v: ['tip', B('Moving a folder does not need `-r`.', 'Without `-Recurse` you get an empty folder and no warning. Moving a folder does not need it.')] },
    { h: 'Delete has no trash can', t: B('`rm file.txt` deletes at once. It does not go to a bin and there is no undo. `rm -r Folder` deletes a folder and everything in it. Read the line twice before you press Enter.', '`rm file.txt` deletes at once. It does not go to the Recycle Bin and there is no undo. `rm Folder -Recurse` deletes a folder and everything in it. Read the line twice before you press Enter.'), v: ['warn', B('Never run a command containing `rm -rf` that you do not fully understand, especially one copied from the internet.', 'Never run a command containing `-Recurse -Force` that you do not fully understand, especially one copied from the internet.')] },
  ],
  setup: sh => { sh.seed('~/draft.txt', 'My first draft\n'); sh.seed('~/junk.txt', 'nothing useful\n'); sh.seed('~/OldStuff/a.txt', 'old\n'); sh.seed('~/OldStuff/b.txt', 'older\n'); },
  watch: [
    { say: 'Make a copy with a new name.', type: 'cp notes.txt notes-backup.txt' },
    { say: 'Move it into Documents.', type: 'mv notes-backup.txt Documents' },
    { say: 'Rename a file by moving it to a new name.', type: 'mv draft.txt story.txt' },
    { say: 'Copy a whole folder.', type: B('cp -r Photos PhotosBackup', 'cp Photos PhotosBackup -Recurse') },
    { say: 'Delete one file. No question asked, no undo.', type: 'rm junk.txt' },
    { say: 'Check the result.', type: 'ls' },
  ],
  tasks: [
    { do: 'Copy `notes.txt` to a new file called `backup.txt`.', hint: '`cp`, then the original, then the new name.', sol: ['cp notes.txt backup.txt'], ok: (r, sh) => has(sh, 'backup.txt') && has(sh, 'notes.txt') },
    { do: 'Rename `draft.txt` to `final.txt`.', hint: '`mv draft.txt final.txt`', sol: ['mv draft.txt final.txt'], ok: (r, sh) => has(sh, 'final.txt') && !has(sh, 'draft.txt') },
    { do: 'Move `final.txt` into `Documents`.', hint: '`mv final.txt Documents`', sol: ['mv final.txt Documents'], ok: (r, sh) => has(sh, 'Documents/final.txt') && !has(sh, 'final.txt') },
    { do: 'Copy the whole `Photos` folder to `PhotosBackup`.', hint: B('Folders need `-r`: `cp -r Photos PhotosBackup`', 'Folders need `-Recurse`: `cp Photos PhotosBackup -Recurse`'), sol: [B('cp -r Photos PhotosBackup', 'cp Photos PhotosBackup -Recurse')], ok: (r, sh) => has(sh, 'PhotosBackup/beach.jpg') },
    { do: 'Delete `junk.txt`.', hint: '`rm junk.txt`', sol: ['rm junk.txt'], ok: (r, sh) => !has(sh, 'junk.txt') },
    { do: 'Delete the folder `OldStuff` and everything in it.', hint: B('`rm -r OldStuff`', '`rm OldStuff -Recurse`'), sol: [B('rm -r OldStuff', 'rm OldStuff -Recurse')], ok: (r, sh) => !has(sh, 'OldStuff') },
  ],
  quiz: [
    { q: 'You deleted a file with `rm`. How do you get it back?', a: ['You cannot, unless you have a backup', 'Open the trash and restore it', 'Press Ctrl + Z'], why: '`rm` skips the trash. This is why backups and version control matter.' },
    { q: '`mv cat.jpg pet.jpg` does what?', a: ['Renames cat.jpg to pet.jpg', 'Copies cat.jpg', 'Joins two pictures'], why: 'Moving to a new name in the same folder is a rename.' },
  ],
  real: 'In your `terminal-practice` folder, make a file, copy it, rename the copy, then delete it. Stay in that folder while you practise deleting.',
  keys: [['cp from to', 'copy'], ['mv from to', 'move or rename'], ['rm file', 'delete for good'], [B('-r', '-Recurse'), 'folder and all its contents']] },

/* ---------------- module 3 ---------------- */
{ m: 'm3', id: 'getting-help', title: 'Getting help', sum: 'Nobody memorises it all. Learn to look things up.',
  learn: [
    { h: 'Experts look things up all day', t: 'There are thousands of commands and options. Nobody remembers them. What experienced people know is **how to find out**, without leaving the terminal.', v: ['tip', 'If you remember only one thing from this lesson: add `--help` to a tool\'s name.'] },
    { h: 'Ask the command itself', t: B('Most commands explain themselves if you add `--help`. For example: `ls --help`. You will see how to use it and a list of options.', 'For PowerShell commands, use `Get-Help`: `Get-Help Get-ChildItem`. Add `-Examples` to see it in use. Tools you install later, such as git or aws, use `--help`.'), v: ['pair', 'You type', 'You get', B([['`ls --help`', 'a short summary'], ['`man ls`', 'the full manual']], [['`Get-Help ls`', 'what it does'], ['`Get-Help ls -Examples`', 'ready-made examples'], ['`git --help`', 'help for installed tools']])] },
    { h: B('Read the manual', 'Find a command by name'), t: B('`man ls` opens the manual page. It is long, so it opens in a pager: Space for more, **q** to quit.', '`Get-Command *Item*` lists every command with "Item" in its name. The stars mean "anything". Since names are Verb-Noun, you can often guess the word to search for.'), v: B(['keys', [['Space', 'next page'], ['/word', 'search for a word'], ['q', 'quit']]], ['term', [['>', 'Get-Command *Item*'], ['', 'Copy-Item'], ['', 'Move-Item'], ['', 'New-Item ...']]]) },
    { h: 'How to read a usage line', t: 'Help pages use a shorthand. Square brackets mean **optional**. Three dots mean **you can repeat it**. Capital or angle-bracket words are placeholders for your own values.', v: ['parts', B([['cp', 'command', 'type as is'], ['[OPTION]...', 'optional', 'none, one or many'], ['SOURCE...', 'required', 'your files'], ['DEST', 'required', 'where to']], [['git commit', 'command', 'type as is'], ['[-m <message>]', 'optional', 'your own text goes in < >']])] },
  ],
  setup: sh => sh.win && sh.install('git'),
  watch: [
    { say: 'Ask for the short help.', type: B('ls --help', 'Get-Help Get-ChildItem') },
    { say: B('There is an option called `-S` that sorts by size. Try it with `-l`.', 'Now ask for examples.'), type: B('ls -lS Photos', 'Get-Help Get-ChildItem -Examples') },
    { say: B('Open the full manual, then press q.', 'Search for commands by name.'), type: B('man mkdir', 'Get-Command *Item*'), in: B(['q'], []) },
  ],
  tasks: B([
    { do: 'Get the short help for `cp`.', hint: '`cp --help`', sol: ['cp --help'], ok: r => ran(r, /^cp\s+--help/) },
    { do: 'Open the manual for `ls`, then press q to leave.', hint: '`man ls`', sol: [{ type: 'man ls', in: ['q'] }], ok: r => ran(r, /^man\s+ls/) },
    { do: 'Use help to find the `ls` option that shows **hidden** names, then use it.', hint: 'Look for "do not hide" in `ls --help`.', sol: ['ls --help', 'ls -a'], ok: r => ran(r, /^ls\s+(-\w*[aA]|--all)/) },
    { do: 'Find the `cat` option that **numbers** the lines, and use it on `notes.txt`.', hint: 'Run `cat --help` first.', sol: ['cat --help', 'cat -n notes.txt'], ok: r => ran(r, /^cat\s/) && /^\s+1\s+Buy milk/.test(r.out) },
  ], [
    { do: 'Get help for `Copy-Item`.', hint: '`Get-Help Copy-Item`', sol: ['Get-Help Copy-Item'], ok: r => ran(r, /^(get-help|help|man)\s+(copy-item|cp|copy)/i) },
    { do: 'Now see only its examples.', hint: 'Add `-Examples`.', sol: ['Get-Help Copy-Item -Examples'], ok: r => ran(r, /^(get-help|help|man)\s.*-ex/i) },
    { do: 'Find every command with `Content` in its name.', hint: '`Get-Command *Content*`', sol: ['Get-Command *Content*'], ok: r => ran(r, /^(get-command|gcm)\s/i) && /Get-Content/.test(r.out) },
    { do: 'Installed tools use a different style. Ask `git` for its help.', hint: '`git --help`', sol: ['git --help'], ok: r => ran(r, /^git\s+(--)?help/i) },
  ]),
  quiz: [
    { q: 'In a help page, what do square brackets mean, as in `[OPTION]`?', a: ['This part is optional', 'Type the brackets too', 'This part is broken'], why: 'You leave the brackets out when typing.' },
    { q: 'You installed a new tool called `rocket`. What is the best first thing to type?', a: ['`rocket --help`', '`rocket please`', '`help me`'], why: 'Nearly every command-line tool understands `--help`.' },
  ],
  real: B('Run `ls --help` (on a Mac, use `man ls`) and find one option you have not seen before.', 'Run `Get-Help Get-ChildItem`. If it offers to download newer help files, you can say no.'),
  keys: B([['command --help', 'short help'], ['man command', 'full manual, q quits']], [['Get-Help Name', 'what it does'], ['Get-Help Name -Examples', 'how to use it'], ['Get-Command *word*', 'find commands'], ['tool --help', 'for installed tools']]) },

{ m: 'm3', id: 'wildcards', title: 'Wildcards and hidden files', sum: 'Act on many files at once, and see what is tucked away.',
  learn: [
    { h: 'A star matches anything', t: '`*` stands for "any letters at all". `*.jpg` means every name ending in .jpg. On a tablet you would tap forty photos one at a time. Here you type one star.', v: ['pair', 'Pattern', 'Matches', [['`*.jpg`', 'beach.jpg, birthday.jpg, mountain.jpg'], ['`b*`', 'beach.jpg, birthday.jpg'], ['`*`', 'everything']]] },
    { h: 'It works with almost any command', t: B('The shell swaps the pattern for the matching names before the command runs. So `cp *.txt Documents` is the same as typing every .txt name yourself.', 'Most PowerShell commands accept wildcards in a path. `cp *.txt Documents` copies every .txt file.'), v: ['flow', ['`cp *.txt Documents`', '`cp notes.txt todo.txt Documents`']] },
    { h: 'Look before you delete', t: 'Wildcards and `rm` are a risky pair. Run `ls` with the pattern first. If the list is right, press Up, change `ls` to `rm`, and run it.', v: ['warn', '`rm *.txt` and `rm * .txt` differ by one space. The second one deletes **everything**. Check with `ls` first.'] },
    { h: 'Some files are hidden', t: B('Any name that starts with a dot is hidden, such as `.bashrc`. They usually hold settings. `ls -a` shows them ("a" for all).', 'Some files and folders are hidden so you do not trip over them. Add `-Force` to show them. Many tools also keep settings in folders that start with a dot, such as `.aws`. Windows shows those normally.'), v: ['term', B([['$', 'ls -a'], ['', '.  ..  .bashrc  Documents  notes.txt']], [['>', 'ls -Force'], ['', '-a-h-  desktop.ini'], ['', '-a---  notes.txt']])] },
  ],
  setup: sh => { for (const n of ['song1.mp3', 'song2.mp3', 'song3.mp3', 'temp1.tmp', 'temp2.tmp', 'report.txt']) sh.seed('~/Downloads/' + n, 'x\n'); if (sh.win) sh.seed('~/Downloads/desktop.ini', '[settings]\n', { hidden: true }); else sh.seed('~/Downloads/.settings', 'theme=blue\n'); sh.seedDir('~/Music'); },
  watch: [
    { say: 'Go to Downloads, which is a bit of a mess.', type: 'cd Downloads' },
    { say: 'List only the songs.', type: 'ls *.mp3' },
    { say: 'Move all of them in one go.', type: B('mv *.mp3 ../Music', 'mv *.mp3 ..\\Music') },
    { say: 'Now the temporary files. Look first.', type: 'ls *.tmp' },
    { say: 'The list is right, so delete them.', type: 'rm *.tmp' },
    { say: 'And show hidden files too.', type: B('ls -a', 'ls -Force') },
  ],
  tasks: [
    { do: 'Go to `Photos` and list only the `.jpg` files.', hint: '`cd Photos`, then `ls *.jpg`', sol: ['cd Photos', 'ls *.jpg'], ok: r => ran(r, L.ls) && /beach\.jpg/.test(r.out) && !/screenshot/.test(r.out) && /mountain/.test(r.out) },
    { do: B('Go to `../Downloads` and look at just the `.tmp` files.', 'Go to `..\\Downloads` and look at just the `.tmp` files.'), hint: 'First `cd`, then `ls` with a pattern.', sol: [B('cd ../Downloads', 'cd ..\\Downloads'), 'ls *.tmp'], ok: (r, sh) => ran(r, L.ls) && /temp1\.tmp/.test(r.out) && !/report/.test(r.out) },
    { do: 'Delete all the `.tmp` files with one command.', hint: '`rm *.tmp`', sol: ['rm *.tmp'], ok: (r, sh) => !has(sh, 'Downloads/temp1.tmp') && !has(sh, 'Downloads/temp2.tmp') && has(sh, 'Downloads/report.txt') },
    { do: 'Move every `.mp3` into the `Music` folder in your home.', hint: 'You can write the destination as `~/Music`.', sol: ['mv *.mp3 ~/Music'], ok: (r, sh) => has(sh, 'Music/song1.mp3') && has(sh, 'Music/song3.mp3') && !has(sh, 'Downloads/song1.mp3') },
    { do: 'Reveal the hidden file in `Downloads`.', hint: B('`ls -a`', '`ls -Force`'), sol: [B('ls -a', 'ls -Force')], ok: r => r.code === 0 && /\.settings|desktop\.ini/.test(r.out) },
  ],
  quiz: [
    { q: 'Which pattern matches `report-may.pdf` and `report-june.pdf`, but not `notes.pdf`?', a: ['`report*`', '`*.pdf`', '`*notes*`'], why: '`*.pdf` would match all three.' },
    { q: 'What is the safest way to delete with a wildcard?', a: ['List the pattern with `ls` first, then delete', 'Delete quickly', 'Add more stars'], why: 'You see exactly what would be deleted.' },
  ],
  real: B('In your home folder, compare `ls` with `ls -a`. All those dot files are settings for your programs.', 'In your home folder, compare `ls` with `ls -Force`. Leave the hidden ones alone for now.'),
  keys: [['*.jpg', 'every name ending in .jpg'], ['ls pattern', 'check before you act'], [B('ls -a', 'ls -Force'), 'show hidden files']] },

{ m: 'm3', id: 'searching', title: 'Searching', sum: 'Find a word in a pile of files, or a file in a pile of folders.',
  learn: [
    { h: 'Two different questions', t: '"Which **line** mentions milk?" is a search inside files. "Where is the **file** called soup?" is a search for names. There is one tool for each.', v: ['pair', 'You are looking for', 'You use', B([['words inside files', '`grep`'], ['files by name', '`find`']], [['words inside files', '`Select-String`'], ['files by name', '`Get-ChildItem -Recurse`']])] },
    { h: 'Search inside a file', t: B('`grep milk notes.txt` prints each line that contains "milk". First what to look for, then where. Add `-i` to ignore capitals.', '`Select-String milk notes.txt` prints each line that contains "milk", with its line number. First what to look for, then where. It ignores capitals. Its nickname is `sls`.'), v: ['parts', B([['grep', 'command', 'search for'], ['-i', 'option', 'ignore capitals'], ['milk', 'pattern', 'this word'], ['notes.txt', 'file', 'in here']], [['Select-String', 'command', 'search for'], ['milk', 'pattern', 'this word'], ['notes.txt', 'file', 'in here']])] },
    { h: 'Search a whole folder', t: B('Add `-r` to look through every file in a folder and its subfolders. Remember the dot, meaning "here": `grep -r milk .`', 'List every file with `-Recurse` and hand the list to Select-String: `ls -Recurse | sls milk`. The `|` sends one command\'s results to the next. The next lesson covers it properly.'), v: ['term', B([['$', 'grep -r milk .'], ['', './notes.txt:Buy milk'], ['', './Documents/recipes/pancakes.txt:1 cup milk']], [['>', 'ls -Recurse | sls milk'], ['', 'notes.txt:1:Buy milk'], ['', 'Documents\\recipes\\pancakes.txt:3:1 cup milk']])] },
    { h: 'Find a file by name', t: B('`find . -name "soup*"` starts here and looks through every subfolder. Put the pattern in quotes so that `find` receives the star.', '`ls -Recurse -Filter soup*` starts here and looks through every subfolder.'), v: ['tip', B('On a big real disk, `find /` can take minutes and print many "Permission denied" lines. Start from a smaller folder.', 'On a big real disk, searching all of `C:\\` can take minutes. Start from a smaller folder.')] },
  ],
  setup: sh => { sh.seed('~/Documents/app.log', 'INFO started\nINFO user signed in\nERROR could not save photo\nINFO user signed out\nERROR disk is full\nINFO stopped\n'); sh.seed('~/Documents/school/essay.txt', 'My essay about whales.\nWhales are large.\n'); },
  watch: [
    { say: 'Which lines mention "buy"? Capitals are ignored.', type: B('grep -i buy notes.txt', 'Select-String buy notes.txt') },
    { say: 'Look through every file for "milk".', type: B('grep -r milk .', 'ls -Recurse | sls milk') },
    { say: 'Now find a file when all you remember is part of its name.', type: B('find . -name "soup*"', 'ls -Recurse -Filter soup*') },
  ],
  tasks: [
    { do: 'Find the line about the dentist in `notes.txt`.', hint: B('`grep dentist notes.txt`', '`Select-String dentist notes.txt`'), sol: [B('grep dentist notes.txt', 'Select-String dentist notes.txt')], ok: r => ran(r, /(grep|sls|select-string)/i) && /dentist/.test(r.out) && !/milk/.test(r.out) },
    { do: B('Show every `ERROR` line in `Documents/app.log`.', 'Show every `ERROR` line in `Documents\\app.log`.'), hint: 'Same command, new word, longer path.', sol: [B('grep ERROR Documents/app.log', 'Select-String ERROR Documents\\app.log')], ok: r => ran(r, /(grep|sls|select-string)/i) && /could not save/.test(r.out) && /disk is full/.test(r.out) && !/INFO/.test(r.out) },
    { do: 'Search **all** your files for the word `tomatoes`.', hint: B('`grep -r tomatoes .` with the dot at the end.', '`ls -Recurse | sls tomatoes`'), sol: [B('grep -r tomatoes .', 'ls -Recurse | sls tomatoes')], ok: r => r.code === 0 && /soup\.txt/.test(r.out) && /tomatoes/.test(r.out) && /grep|sls|select-string/i.test(r.cmd) },
    { do: 'Find where the file `essay.txt` is.', hint: B('`find . -name "essay.txt"`', '`ls -Recurse -Filter essay.txt`'), sol: [B('find . -name "essay.txt"', 'ls -Recurse -Filter essay.txt')], ok: r => r.code === 0 && /school/.test(r.out) && /essay/.test(r.out) && /find|-r|-fi/i.test(r.cmd) && !/budget/.test(r.out) },
  ],
  quiz: [
    { q: 'You want every line that says "error" in a log. Which tool?', a: [B('`grep`', '`Select-String`'), B('`find`', '`Get-ChildItem`'), '`mkdir`'], why: 'You are searching inside a file, not for a file name.' },
    { q: B('What does the dot mean in `grep -r milk .`?', 'What does `-Recurse` mean?'), a: B(['Start in this folder', 'End of sentence', 'Match any file type'], ['Include every folder inside this one', 'Run the command again', 'Sort the results']), why: B('`.` always means "the folder I am in".', 'It keeps going down through subfolders.') },
  ],
  real: B('In a folder with some text files, try `grep -r -i "your word" .`', 'In a folder with some text files, try `ls -Recurse | sls "your word"`'),
  keys: B([['grep word file', 'search in a file'], ['grep -r word .', 'search in all files here'], ['find . -name "x*"', 'find files by name']], [['Select-String word file', 'search in a file'], ['ls -Recurse | sls word', 'search in all files here'], ['ls -Recurse -Filter x*', 'find files by name']]) },

{ m: 'm3', id: 'pipes', title: 'Pipes and saving output', sum: 'Join small commands into something powerful.',
  learn: [
    { h: 'Commands produce output', t: 'So far the replies have gone to your screen. You can send them somewhere else: into a **file**, or into **another command**.', v: ['flow', ['command', 'screen']] },
    { h: '`>` saves to a file', t: '`ls > list.txt` puts the list in a file and shows nothing. Careful: a single `>` **replaces** whatever was there. Use `>>` to **add** to the end.', v: ['pair', 'Symbol', 'What it does', [['`>`', 'save, replacing the old contents'], ['`>>`', 'add to the end']]] },
    { h: '`|` passes results along', t: 'The `|` symbol is called a **pipe**. It sends the output of the command on the left into the command on the right. On many keyboards it is above the Enter key, with Shift.', v: ['flow', ['`cat notes.txt`', '`sort`', 'screen']] },
    { h: 'Small tools, joined up', t: B('Each tool does one small job. `sort` puts lines in order, `head` keeps the first few, `wc -l` counts lines. Join them to answer real questions.', 'Each tool does one small job. `sort` puts things in order, `select -First 3` keeps the first few, `measure` counts. Join them to answer real questions. PowerShell passes whole items down the pipe, not just text, so you can sort files by `Length`.'), v: ['pair', 'Question', 'Answer', B([['How many photos?', '`ls Photos | wc -l`'], ['Which lines mention buy, in order?', '`grep Buy notes.txt | sort`']], [['How many photos?', '`ls Photos | measure`'], ['What is the biggest file?', '`ls | sort Length -Descending | select -First 1`']])] },
  ],
  setup: sh => sh.seed('~/names.txt', 'Mia\nOmar\nAda\nMia\nZoe\nBen\nAda\n'),
  watch: [
    { say: 'Save a sentence to a file. Nothing appears on screen.', type: 'echo "first line" > log.txt' },
    { say: 'Add a second line with two arrows.', type: 'echo "second line" >> log.txt' },
    { say: 'Both lines are there.', type: 'cat log.txt' },
    { say: 'Now a pipe. Read the file, then sort it.', type: 'cat names.txt | sort' },
    { say: 'Add another step to drop the repeats.', type: B('cat names.txt | sort | uniq', 'cat names.txt | sort | select -Unique') },
    { say: 'And one more, to count what is left.', type: B('cat names.txt | sort | uniq | wc -l', 'cat names.txt | sort | select -Unique | measure') },
  ],
  tasks: [
    { do: 'Save the words `buy bread` in a file called `list.txt`.', hint: '`echo "buy bread" > list.txt`', sol: ['echo "buy bread" > list.txt'], ok: (r, sh) => /buy bread/i.test(text(sh, 'list.txt')) },
    { do: 'Add `buy eggs` on a second line, keeping the first.', hint: 'Two arrows this time: `>>`', sol: ['echo "buy eggs" >> list.txt'], ok: (r, sh) => /buy bread[\s\S]*\n[\s\S]*buy eggs/i.test(text(sh, 'list.txt')) },
    { do: 'Show `names.txt` in alphabetical order, using a pipe.', hint: '`cat names.txt | sort`', sol: ['cat names.txt | sort'], ok: r => r.code === 0 && /\|/.test(r.cmd) && /^Ada\n/.test(r.out) && /Zoe\n$/.test(r.out) },
    { do: 'Count the things in the `Photos` folder with a pipe.', hint: B('`ls Photos | wc -l`', '`ls Photos | measure`'), sol: [B('ls Photos | wc -l', 'ls Photos | measure')], ok: r => r.code === 0 && /\|/.test(r.cmd) && /\b4\b/.test(r.out) && /photos/i.test(r.cmd) },
    { do: 'Save the sorted names into a new file called `sorted.txt`.', hint: '`cat names.txt | sort > sorted.txt`', sol: ['cat names.txt | sort > sorted.txt'], ok: (r, sh) => /^Ada\n/.test(text(sh, 'sorted.txt')) && /Zoe\n$/.test(text(sh, 'sorted.txt')) },
  ],
  quiz: [
    { q: '`list.txt` has 50 lines. You run `echo "hi" > list.txt`. How many lines now?', a: ['1', '51', '50'], why: 'A single arrow replaces the file. Use `>>` to add.' },
    { q: 'What does a pipe do?', a: ['Sends one command\'s output into the next command', 'Runs two commands and ignores both', 'Saves a file'], why: 'The left side produces, the right side receives.' },
  ],
  real: B('Try `ls | wc -l` in your real home folder to count what is there.', 'Try `ls | measure` in your real home folder to count what is there.'),
  keys: [['>', 'save, replacing'], ['>>', 'add to the end'], ['|', 'pass to the next command'], [B('wc -l', 'measure'), 'count']] },
);
})();
