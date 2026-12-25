import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import prisma from '@/lib/prisma'
import { canReadModelProfile } from '@/lib/model-list'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const email = request.nextUrl.searchParams.get('email')
        if (!email) {
            return NextResponse.json({ error: 'Email is required' }, { status: 400 })
        }

        const account = await prisma.user.findUnique({
            where: { email },
            select: {
                id: true,
                profileType: true,
                name: true,
                phone: true,
                role: true,
                bio: true,
            },
        })

        if (!account || (account.profileType === 'MODEL' && account.id !== session.user.id &&
            !await canReadModelProfile(session.user.id, account.id))) {
            return NextResponse.json({ found: false })
        }

        const { profileType, ...user } = account
        if (profileType === 'MODEL') user.role = 'Model'
        return NextResponse.json({ found: true, user })
    } catch (error) {
        console.error('Error checking user:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
