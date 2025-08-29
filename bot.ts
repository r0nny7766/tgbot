import { Telegraf } from 'telegraf';
import express from 'express';
import 'dotenv/config';

const app = express();

const chatId : number = -1003035079032;

const bot = new Telegraf(process.env.BOT_TOKEN!);

const gifs : string[] = [
    'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExY2NhdTB4NWVyeHlia3c2OWhxeHNlbWc5eWd3NmgzcmUxanBocGNmYiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/vxvNnIYFcYqEE/giphy.gif',
    'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExY2NhdTB4NWVyeHlia3c2OWhxeHNlbWc5eWd3NmgzcmUxanBocGNmYiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/gSIz6gGLhguOY/giphy.gif',
    'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExY2NhdTB4NWVyeHlia3c2OWhxeHNlbWc5eWd3NmgzcmUxanBocGNmYiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/mEtSQlxqBtWWA/giphy.gif',
    'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExY2NhdTB4NWVyeHlia3c2OWhxeHNlbWc5eWd3NmgzcmUxanBocGNmYiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/3XlEk2RxPS1m8/giphy.gif',
    'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExY2NhdTB4NWVyeHlia3c2OWhxeHNlbWc5eWd3NmgzcmUxanBocGNmYiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/pfGBhQSaYAO5y/giphy.gif',
    'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExY2NhdTB4NWVyeHlia3c2OWhxeHNlbWc5eWd3NmgzcmUxanBocGNmYiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/YpYjA3h47xroZN4Etx/giphy.gif',
    'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExY2NhdTB4NWVyeHlia3c2OWhxeHNlbWc5eWd3NmgzcmUxanBocGNmYiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/uG3lKkAuh53wc/giphy.gif',
    'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExY2NhdTB4NWVyeHlia3c2OWhxeHNlbWc5eWd3NmgzcmUxanBocGNmYiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/1v6NLTj3ND6Ss/giphy.gif',
];

const commands = [
    { command: 'help', description: 'Подробные инструкции' },
];

bot.telegram.setMyCommands(commands);

bot.catch((err, ctx) => {
    const error1 = err as { response?: { error_code?: number }};
    if (error1.response && error1.response.error_code == 400) bot.telegram.sendMessage(chatId, 'Сделай админом долбаеб');
});

function formatDuration(ms: number) : string {
    let rest = ms;

    const days = Math.floor(rest / 86400000);
    rest %= 86400000;

    const hours = Math.floor(rest / 3600000);
    rest %= 3600000;

    const minutes = Math.floor(rest / 60000);
    
    const parts : string[] = [];
    if (days) parts.push(`${days}д`);
    if (hours) parts.push(`${hours}ч`);
    if (minutes) parts.push(`${minutes}м`);

    return parts.join(' ');
}

function muteTime(args: string[]): { time: number, reason: string } {
    let total = 0;
    
    const multipliers: Record<'m' | 'h' | 'd', number> = {
        'm': 60000,
        'h': 3600000,
        'd': 86400000,
    };
    
    while (args.length > 0) {
        const part = args[0];
        const match = part?.match(/^(\d+)([smhd])$/);
        if (!match || !match[1]) break;

        const num = parseInt(match[1], 10);
        const unit = match[2] as 'm' | 'h' | 'd';
        total += num * multipliers[unit];
        
        args.shift();
    }

    const reason = args.join(' ');
    return { time: total, reason };
}

async function mute(id: number, time: number, reason: string) {
    try {
        const member = await bot.telegram.getChatMember(chatId, id);
        const username = member.user.username ? "@" + member.user.username : member.user.first_name;
        const membergs = member.status;

        const until = Math.floor((Date.now() + time) / 1000);

        if (membergs == 'administrator' || membergs == 'creator') {
            bot.telegram.sendMessage(chatId, 'Ебу дал? Он админ');
            return;
        }

        await bot.telegram.restrictChatMember(chatId, id, {
            permissions: {
                can_send_messages: false,
                can_send_other_messages: false,
            },
            until_date: until,
        });

        const durationText = formatDuration(time);
        
        await bot.telegram.sendMessage(chatId, 
            `Пользователь ${username} замучен.\nПричина: ${reason}\nЗамучен на: ${durationText}`
        );
    } catch (err: any) {
        if (err.response?.error_code === 400) {
            await bot.telegram.sendMessage(chatId, 'Ebanaya oshibka');
        } else {
            console.error('Ошибка:', err);
        }
    }
}

async function unmute(id: number, reason: string) {
    try {
        const member = await bot.telegram.getChatMember(chatId, id);
        const username = member.user.username ? "@" + member.user.username : member.user.first_name;
        const membergs = member.status;

        if (membergs == 'administrator' || membergs == 'creator') return;
        
        await bot.telegram.restrictChatMember(chatId, id, {
            permissions: {
                can_send_audios: true,
                can_send_documents: true,
                can_send_messages: true,
                can_send_other_messages: true,
                can_send_photos: true,
                can_send_polls: true,
                can_send_video_notes: true,
                can_send_videos: true,
                can_send_voice_notes: true,
            },
        });

        await bot.telegram.sendMessage(chatId, 
            `Пользователь ${username} размучен.
Причина: ${reason}`
            );
    } catch (err: any) {
        if (err.response?.error_code === 400) {
            await bot.telegram.sendMessage(chatId, 'ebanaya oshibka');
        } else {
            console.error('Ошибка:', err);
        }
    }
}

async function kick(id: number, reason: string) {
    try {
        const member = await bot.telegram.getChatMember(chatId, id);
        const username = member.user.username ? "@" + member.user.username : member.user.first_name;
        const membergs = member.status;

        const until = Math.floor(Date.now() / 1000 + 60);

        if (membergs == 'administrator' || membergs == 'creator') {
            bot.telegram.sendMessage(chatId, 'Ебу дал? Он админ');
            return;
        }

        await bot.telegram.banChatMember(chatId, id, until);
        
        await bot.telegram.sendMessage(chatId, 
                `Пользователь ${username} кикнут.
Причина: ${reason}`
            );
    } catch (err: any) {
        if (err.response?.error_code === 400) {
            await bot.telegram.sendMessage(chatId, 'Ebanaya oshibka');
        } else {
            console.error('Ошибка:', err);
        }
    }
}

async function ban(id: number, time: number, reason: string) {
    try {
        const member = await bot.telegram.getChatMember(chatId, id);
        const username = member.user.username ? "@" + member.user.username : member.user.first_name;
        const membergs = member.status;

        const until = Math.floor((Date.now() + time) / 1000);

        if (membergs == 'administrator' || membergs == 'creator') {
            bot.telegram.sendMessage(chatId, 'Ебу дал? Он админ');
            return;
        }

        await bot.telegram.banChatMember(chatId, id, until);

        const durationText = formatDuration(time);
        
        await bot.telegram.sendMessage(chatId, 
            `Пользователь ${username} забанен.\nПричина: ${reason}\nЗабанен на: ${durationText}`
        );
    } catch (err: any) {
        if (err.response?.error_code === 400) {
            await bot.telegram.sendMessage(chatId, 'Ebanaya oshibka');
        } else {
            console.error('Ошибка:', err);
        }
    }
}

async function unban(id: number, reason: string) {
    try {
        const member = await bot.telegram.getChatMember(chatId, id);
        const username = member.user.username ? "@" + member.user.username : member.user.first_name;
        const membergs = member.status;

        if (membergs == 'administrator' || membergs == 'creator') {
            bot.telegram.sendMessage(chatId, 'Ебу дал? Он админ');
            return;
        }

        await bot.telegram.unbanChatMember(chatId, id);
        
        await bot.telegram.sendMessage(chatId, 
            `Пользователь ${username} разбанен.\nПричина: ${reason}`
        );
    } catch (err: any) {
        if (err.response?.error_code === 400) {
            await bot.telegram.sendMessage(chatId, 'Ebanaya oshibka');
        } else {
            console.error('Ошибка:', err);
        }
    }
}

bot.command('help', (ctx) => ctx.reply(
`Основные команды:\n
/mute 1d 3h 12m хуйло -- дать мут (день - d, час- h, минут - m.  хуйло - причина)
/unmute не хуйло -- снимает мут
/ban 1d еблан -- банит
/unban не еблан -- разбанит
/kick еблан 100% -- кикает
/help -- это сообщение
Уебать -- дать по ебалу`
));

bot.start( async (ctx) => ctx.reply('Здарова епта'));

bot.command('mute', async (ctx) => {
    const reply = ctx.message.reply_to_message;
    const args = ctx.message.text.split(' ').slice(1);
    let userId : number = 0;
    let muter = await bot.telegram.getChatMember(chatId, ctx.message.from.id);

    if (muter.status != 'administrator' && muter.status != 'creator') return;

    if (!reply) return;

    if (reply?.from) {
        userId = reply.from.id;
    }

    const { time: muteTimes, reason } = muteTime(args);

    await mute(userId, muteTimes, reason);
});

bot.command('unmute', async (ctx) => {
    const reply = ctx.message.reply_to_message;
    const args = ctx.message.text.split(' ').slice(1);
    let userId : number = 0;
    let muter = await bot.telegram.getChatMember(chatId, ctx.message.from.id);

    if (muter.status != 'administrator' && muter.status != 'creator') return;

    if (!reply) return;

    if (reply?.from) {
        userId = reply.from.id;
    }

    const reason : string = args.join(' ');
    
    await unmute(userId, reason);
});

bot.command('kick', async (ctx) => {
    const reply = ctx.message.reply_to_message;
    const args = ctx.message.text.split(' ').slice(1);
    let userId : number = 0;
    let muter = await bot.telegram.getChatMember(chatId, ctx.message.from.id);

    if (muter.status != 'administrator' && muter.status != 'creator') return;

    if (reply?.from) {
        userId = reply.from.id;
    }

    if (!reply) return;

    const reason : string = args.join(' ');

    kick(userId, reason);
});

bot.command('ban', async (ctx) => {
    const reply = ctx.message.reply_to_message;
    const args = ctx.message.text.split(' ').slice(1);
    let userId : number = 0;
    let muter = await bot.telegram.getChatMember(chatId, ctx.message.from.id);

    if (muter.status != 'administrator' && muter.status != 'creator') return;

    if (!reply) return;

    if (reply?.from) {
        userId = reply.from.id;
    }

    const { time: muteTimes, reason } = muteTime(args);

    await ban(userId, muteTimes, reason);
});

bot.command('unban', async (ctx) => {
    const reply = ctx.message.reply_to_message;
    const args = ctx.message.text.split(' ').slice(1);
    const reason = args.join(' ');
    let userId : number = 0;
    let muter = await bot.telegram.getChatMember(chatId, ctx.message.from.id);

    if (muter.status != 'administrator' && muter.status != 'creator') return;

    if (!reply) return;

    if (reply?.from) {
        userId = reply.from.id;
    }

    await unban(userId, reason);
});

bot.hears('Уебать', async (ctx) => {
    const randomint = Math.floor(Math.random() * gifs.length);
    await ctx.replyWithAnimation(gifs[randomint]!);
});

app.use(bot.webhookCallback('/webhook'));

const PORT = process.env.PORT || 3000;
const URL = process.env.RENDER_EXTERNAL_URL;

bot.telegram.setWebhook(`${URL}/webhook`);

app.get('/', (req, res) => res.send('Bot works!'));

app.listen(PORT);

bot.launch();