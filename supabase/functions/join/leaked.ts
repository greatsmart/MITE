// Is this a password that thieves already try? Used when joining and when changing a password.
const EASY = /^(password|passw0rd|qwerty|qwertyuiop|iloveyou|welcome|admin|football|arsenal|chelsea|nigeria|kano|jesus|blessing|mite|miteoriginals|abc|letmein)?[0-9!@#$.]*$/i;

const sha1 = async (text: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();

/**
 * Asks Have I Been Pwned, which only ever receives the first 5 letters of a scrambled copy,
 * so it can't learn the password. If it doesn't answer, the short list above still applies.
 */
export async function isLeaked(password: string, email = ''): Promise<boolean> {
  const plain = password.toLowerCase();
  if (EASY.test(password) || new Set(plain).size < 4 || (email && (plain === email || plain === email.split('@')[0]))) return true;
  try {
    const mark = await sha1(password);
    const res = await fetch(`https://api.pwnedpasswords.com/range/${mark.slice(0, 5)}`, { headers: { 'Add-Padding': 'true' }, signal: AbortSignal.timeout(3000) });
    if (!res.ok) return false;
    return (await res.text()).split('\n').some((line) => {
      const [rest, times] = line.trim().split(':');
      return rest === mark.slice(5) && Number(times) > 0;
    });
  } catch {
    return false;
  }
}
