import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { SPORTS } from '@/constants/sports';

type SportSlug = (typeof SPORTS)[number]['slug'];
const SPORT_SLUGS: SportSlug[] = SPORTS.map((s) => s.slug);
const BUCKET_NAME = 'avatars';
const MAX_AVATAR_SIZE = 3 * 1024 * 1024;
const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

async function parseRegisterDojangPayload(req: NextRequest) {
  const contentType = req.headers.get('content-type') ?? '';
  if (contentType.includes('multipart/form-data')) {
    const formData = await req.formData();
    const avatarEntry = formData.get('avatar');
    const avatarFile =
      avatarEntry instanceof File && avatarEntry.size > 0 ? avatarEntry : null;

    return {
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
      name: formData.get('name') ? String(formData.get('name')) : undefined,
      nickname: String(formData.get('nickname') ?? ''),
      sport: String(formData.get('sport') ?? ''),
      licenseNumber: String(formData.get('licenseNumber') ?? ''),
      ownerName: String(formData.get('ownerName') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      address: String(formData.get('address') ?? ''),
      businessFileUrl: formData.get('businessFileUrl')
        ? String(formData.get('businessFileUrl'))
        : undefined,
      avatarFile,
    };
  }

  const body = await req.json();
  return {
    email: String(body.email ?? ''),
    password: String(body.password ?? ''),
    name: body.name,
    nickname: String(body.nickname ?? ''),
    sport: String(body.sport ?? ''),
    licenseNumber: String(body.licenseNumber ?? ''),
    ownerName: String(body.ownerName ?? ''),
    phone: String(body.phone ?? ''),
    address: String(body.address ?? ''),
    businessFileUrl: body.businessFileUrl,
    avatarFile: null,
  };
}

export async function POST(req: NextRequest) {
  const {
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
  } = await parseRegisterDojangPayload(req);

  if (!sport || !SPORT_SLUGS.includes(sport as SportSlug)) {
    return NextResponse.json(
      { error: '운동 종목을 선택해주세요.' },
      { status: 400 },
    );
  }

  const validSport = sport as SportSlug;

  if (avatarFile) {
    if (!ALLOWED_TYPES[avatarFile.type]) {
      return NextResponse.json(
        { error: 'JPG, PNG, WEBP 형식의 이미지만 업로드할 수 있습니다.' },
        { status: 400 },
      );
    }
    if (avatarFile.size > MAX_AVATAR_SIZE) {
      return NextResponse.json(
        { error: '프로필 이미지는 3MB 이하만 등록할 수 있습니다.' },
        { status: 400 },
      );
    }
  }

  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  let avatarUrl: string | null = null;
  let uploadedPath: string | null = null;

  if (avatarFile) {
    const ext = ALLOWED_TYPES[avatarFile.type];
    const filePath = `${data.user.id}/${Date.now()}.${ext}`;
    const buffer = Buffer.from(await avatarFile.arrayBuffer());

    const { error: uploadError } = await supabaseAdmin.storage
      .from(BUCKET_NAME)
      .upload(filePath, buffer, {
        contentType: avatarFile.type,
        cacheControl: '3600',
        upsert: false,
      });

    if (!uploadError) {
      uploadedPath = filePath;
      const { data: publicData } = supabaseAdmin.storage
        .from(BUCKET_NAME)
        .getPublicUrl(filePath);
      avatarUrl = publicData.publicUrl;
    }
  }

  const { error: profileError } = await supabaseAdmin.from('profiles').upsert({
    id: data.user.id,
    name,
    nickname,
    sports: validSport,
    email_value: email,
    role: 'manager',
    avatar_url: avatarUrl,
  });

  if (profileError) {
    if (uploadedPath) {
      await supabaseAdmin.storage.from(BUCKET_NAME).remove([uploadedPath]);
    }
    await supabaseAdmin.auth.admin.deleteUser(data.user.id);
    return NextResponse.json({ error: profileError.message }, { status: 500 });
  }

  const { error: dojangError } = await supabaseAdmin.from('dojang').insert({
    profile_id: data.user.id,
    business_number: licenseNumber,
    representative: ownerName,
    phone_value: phone,
    address,
    business_file_url: businessFileUrl,
  });

  if (dojangError) {
    if (uploadedPath) {
      await supabaseAdmin.storage.from(BUCKET_NAME).remove([uploadedPath]);
    }
    await supabaseAdmin.from('profiles').delete().eq('id', data.user.id);
    await supabaseAdmin.auth.admin.deleteUser(data.user.id);
    return NextResponse.json({ error: dojangError.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
