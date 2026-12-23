import { publicApi } from '@/api-services'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useCategories } from '@/hooks/useCategories'
import { usePageTitle } from '@/hooks/usePageTitle'
import {
  AudienceSection,
  CategoryMarquee,
  FeatureBento,
  FeaturedSection,
  HomeHero,
  LatestSection,
} from './components'
import { HOME_FEATURED_LIMIT, HOME_LATEST_LIMIT } from './lib/home'

export function HomePage() {
  const { categories } = useCategories()
  usePageTitle()

  const homeState = useAsyncData(async () => {
    const [featuredRes, latestRes] = await Promise.all([
      publicApi.getTools({ featured: '1', limit: HOME_FEATURED_LIMIT, sort: 'created' }),
      publicApi.getTools({ limit: HOME_LATEST_LIMIT, sort: 'created' }),
    ])
    const featuredData = featuredRes.data.data
    const latestData = latestRes.data.data
    if (!featuredData || !latestData) throw new Error('数据为空')
    return {
      featured: featuredData.items,
      latest: latestData.items,
      stats: latestData.stats,
    }
  }, [])

  const featured = homeState.data?.featured ?? []
  const latest = homeState.data?.latest ?? []
  const stats = homeState.data?.stats
  const showFeatured = homeState.loading || featured.length > 0

  return (
    <>
      <HomeHero stats={stats} loading={homeState.loading} latest={latest} />

      <CategoryMarquee categories={categories} />

      <AudienceSection />

      <FeatureBento tools={latest} categories={categories} />

      {showFeatured && <FeaturedSection tools={featured} loading={homeState.loading} />}

      <LatestSection
        tools={latest}
        loading={homeState.loading}
        error={homeState.error}
        onRetry={homeState.reload}
      />
    </>
  )
}
