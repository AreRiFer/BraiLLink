import { createClient } from "npm:@supabase/supabase-js@2";
const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {status, headers:{...cors,"Content-Type":"application/json"}});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", {headers: cors});
  try {
    const auth = req.headers.get("Authorization") ?? "";
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {global:{headers:{Authorization:auth}}});
    const {data:{user}} = await db.auth.getUser(auth.replace("Bearer ",""));
    if (!user) return json({error:"login required"}, 401);
    const {data:allowed} = await db.rpc("use_ai");
    if (!allowed) return json({error:"daily limit"}, 429);

    const {messages, lang} = await req.json();
    const clean = (messages as {role:string,content:string}[]).slice(-9)
      .map(m => ({role: m.role === "assistant" ? "assistant" : "user", content: String(m.content).slice(0,1500)}));
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method:"POST",
      headers:{"x-api-key":Deno.env.get("ANTHROPIC_API_KEY")!,"anthropic-version":"2023-06-01","content-type":"application/json"},
      body: JSON.stringify({
        model:"claude-haiku-5-5", max_tokens:600,
        system:`You are the BraiLLink assistant for blind and elderly users. Reply in ${lang === "en" ? "English" : "Thai"}, short plain sentences with no markdown, since replies are read aloud. Explain how to use the app (scan a label, check the text, set reminder times, make a braille label; braille supports Thai, English and numbers; reminders ring only while the app is open). For medicine questions give general information only. Never guess a dose or identify a medicine from its appearance; tell the user to check the label or ask a pharmacist. For emergencies or overdose tell them to call 1669 now.`,
        messages: clean,
      }),
    });
    if (!r.ok) return json({error:"ai error"}, 502);
    const out = await r.json();
    return json({reply: out.content.filter((c:{type:string}) => c.type === "text").map((c:{text:string}) => c.text).join("")});
  } catch { return json({error:"bad request"}, 400); }
});
