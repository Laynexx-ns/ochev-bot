import Cerebras from "@cerebras/cerebras_cloud_sdk";
import { Bot } from "gramio";
import pino from "pino";

const bot = new Bot(process.env.TG_BOT as string);
const logger = pino({
  transport: {
    target: "pino-pretty",
    options: {
      colorize: true,
      translateTime: "SYS:standard",
      ignore: "pid,hostname",
    },
  },
});

const cerebras = new Cerebras({
  apiKey: process.env.CEREBRAS_API_KEY,
});

const systemPrompt = process.env.SYS_PROMPT;
console.log(systemPrompt);
async function get_ai_response(prompt: string): Promise<string> {
  try {
    const completion = (await cerebras.chat.completions.create({
      model: "llama-3.3-70b",
      messages: [
        { role: "system", content: systemPrompt as string },
        { role: "user", content: prompt },
      ],
      max_completion_tokens: 1024,
      temperature: 0.2,
      top_p: 1,
      stream: false,
    })) as Cerebras.Completion;
    return completion.choices[0].message.content as string;
  } catch (e) {
    throw new Error(e as string);
  }

  return "";
}

bot.command("o", async (context) => {
  if (!context.text) {
    return context.send("очевидно что я не могу отвечать на пустой вопрос");
  }
  try {
    const text = await get_ai_response(context.text);
    logger.info({
      msg: context.text,
      resp: text,
    });
    return context.send(text);
  } catch (e) {
    logger.error({
      msg: context.text,
      error: e,
    });
    return context.send("произошла непредвиденная ошибка😭");
  }
});

bot.start();
