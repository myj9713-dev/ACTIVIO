import { getSupabaseBrowserClient } from '@/lib/supabase/client';

export async function registerGeneral({
  email,
  password,
  name,
  nickname,
  sport,
  avatarFile,
}: {
  email: string;
  password: string;
  name?: string;
  nickname: string;
  sport: string;
  avatarFile?: File | null;
}) {
  const init: RequestInit = avatarFile
    ? (() => {
        const formData = new FormData();
        formData.append('email', email);
        formData.append('password', password);
        if (name) formData.append('name', name);
        formData.append('nickname', nickname);
        formData.append('sport', sport);
        formData.append('avatar', avatarFile);
        return { method: 'POST', body: formData };
      })()
    : {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name, nickname, sport }),
      };

  const res = await fetch('/api/register', init);

  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error);
  }
}

export async function registerDojang({
  email,
  password,
  name,
  nickname,
  sport,
  licenseNumber,
  ownerName,
  phone,
  address,
  businessFileUrl,
  avatarFile,
}: {
  email: string;
  password: string;
  name?: string;
  nickname: string;
  sport: string;
  licenseNumber: string;
  ownerName: string;
  phone: string;
  address: string;
  businessFileUrl?: string;
  avatarFile?: File | null;
}) {
  const init: RequestInit = avatarFile
    ? (() => {
        const formData = new FormData();
        formData.append('email', email);
        formData.append('password', password);
        if (name) formData.append('name', name);
        formData.append('nickname', nickname);
        formData.append('sport', sport);
        formData.append('licenseNumber', licenseNumber);
        formData.append('ownerName', ownerName);
        formData.append('phone', phone);
        formData.append('address', address);
        if (businessFileUrl) {
          formData.append('businessFileUrl', businessFileUrl);
        }
        formData.append('avatar', avatarFile);
        return { method: 'POST', body: formData };
      })()
    : {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          name,
          nickname,
          sport,
          licenseNumber,
          ownerName,
          phone,
          address,
          businessFileUrl,
        }),
      };

  const res = await fetch('/api/register-dojang', init);

  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error);
  }
}

export async function uploadBusinessFile(file: File): Promise<string> {
  const ext = file.name.split('.').pop();
  const fileName = `${Date.now()}.${ext}`;

  const { error } = await getSupabaseBrowserClient()
    .storage.from('business-files')
    .upload(fileName, file);
  if (error) throw error;

  const { data } = getSupabaseBrowserClient()
    .storage.from('business-files')
    .getPublicUrl(fileName);
  return data.publicUrl;
}

export async function loginUser({
  email,
  password,
}: {
  email: string;
  password: string;
}) {
  const { error, data } =
    await getSupabaseBrowserClient().auth.signInWithPassword({
      email,
      password,
    });
  if (error) throw error;

  const { data: profile } = await getSupabaseBrowserClient()
    .from('profiles')
    .select('nickname, role')
    .eq('id', data.user.id)
    .single();

  return { user: data.user, profile };
}
