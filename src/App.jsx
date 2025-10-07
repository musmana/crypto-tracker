import { useState, useEffect, useRef } from 'react'
import './App.css'

function App() {
  // State management
  const [cryptoList, setCryptoList] = useState([])
  const [lastUpdated, setLastUpdated] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  
  // Ref to store previous prices for comparison
  const previousPrices = useRef({})

  // Popular cryptocurrencies to track
  const trackedCryptos = [
    'bitcoin', 'ethereum', 'binancecoin', 'ripple', 'cardano',
    'solana', 'dogecoin', 'polkadot', 'litecoin', 'chainlink',
    'bitcoin-cash', 'stellar', 'monero', 'ethereum-classic', 'vechain'
  ]

  // Format currency
  const formatCurrency = (amount) => {
    if (amount < 0.01) return '$' + amount.toFixed(6)
    if (amount < 1) return '$' + amount.toFixed(4)
    return '$' + amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  }

  // Format percentage with color
  const formatPercentage = (percent) => {
    const value = percent?.toFixed(2) || '0.00'
    const isPositive = percent > 0
    return (
      <span className={`percentage ${isPositive ? 'positive' : 'negative'}`}>
        {isPositive ? '↗ ' : '↘ '}{Math.abs(value)}%
      </span>
    )
  }

  // Determine price change direction
  const getPriceChange = (currentPrice, coinId) => {
    const previousPrice = previousPrices.current[coinId]
    if (!previousPrice) return 'neutral'
    
    if (currentPrice > previousPrice) return 'up'
    if (currentPrice < previousPrice) return 'down'
    return 'neutral'
  }

  // Fetch cryptocurrency data
  const fetchCryptoData = async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setIsRefreshing(true)
    } else {
      setLoading(true)
    }

    try {
      setError('')
      
      const ids = trackedCryptos.join(',')
      const response = await fetch(
        `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids}&order=market_cap_desc&per_page=100&page=1&sparkline=false&price_change_percentage=24h`
      )

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`)
      }

      const data = await response.json()

      // Update previous prices before setting new data
      data.forEach(coin => {
        previousPrices.current[coin.id] = coin.current_price
      })

      setCryptoList(data)
      setLastUpdated(new Date())
      
    } catch (err) {
      console.error('Failed to fetch crypto data:', err)
      setError(err.message || 'Failed to fetch cryptocurrency data')
    } finally {
      setLoading(false)
      setIsRefreshing(false)
    }
  }

  // Initial fetch and polling setup
  useEffect(() => {
    fetchCryptoData()

    // Set up polling every 10 seconds
    const intervalId = setInterval(() => {
      fetchCryptoData()
    }, 10000)

    // Cleanup interval on unmount
    return () => {
      clearInterval(intervalId)
    }
  }, [])

  // Manual refresh handler
  const handleRefresh = () => {
    fetchCryptoData(true)
  }

  // Calculate market summary
  const marketSummary = {
    totalMarketCap: cryptoList.reduce((sum, coin) => sum + coin.market_cap, 0),
    gainers: cryptoList.filter(coin => coin.price_change_percentage_24h > 0).length,
    losers: cryptoList.filter(coin => coin.price_change_percentage_24h < 0).length
  }

  return (
    <div className="crypto-tracker">
      <div className="container">
        {/* Header */}
        <header className="header">
          <div className="header-content">
            <h1>🚀 Live Crypto Tracker</h1>
            <p>Real-time cryptocurrency prices updated every 10 seconds</p>
          </div>
          <div className="header-actions">
            <button 
              className={`refresh-btn ${isRefreshing ? 'refreshing' : ''}`}
              onClick={handleRefresh}
              disabled={isRefreshing}
            >
              {isRefreshing ? '🔄 Refreshing...' : '🔄 Refresh Now'}
            </button>
          </div>
        </header>

        {/* Market Summary */}
        {cryptoList.length > 0 && (
          <div className="market-summary">
            <div className="summary-card">
              <h3>Tracked Coins</h3>
              <p>{cryptoList.length}</p>
            </div>
            <div className="summary-card">
              <h3>24h Gainers</h3>
              <p className="positive">{marketSummary.gainers}</p>
            </div>
            <div className="summary-card">
              <h3>24h Losers</h3>
              <p className="negative">{marketSummary.losers}</p>
            </div>
            <div className="summary-card">
              <h3>Last Updated</h3>
              <p>{lastUpdated ? lastUpdated.toLocaleTimeString() : '--:--:--'}</p>
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="error-banner">
            <div className="error-content">
              <span className="error-icon">⚠️</span>
              <span>{error}</span>
              <button onClick={handleRefresh} className="retry-btn">
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && !isRefreshing && (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading cryptocurrency data...</p>
          </div>
        )}

        {/* Crypto List */}
        <main className="crypto-grid">
          {cryptoList.map((crypto) => {
            const priceChange = getPriceChange(crypto.current_price, crypto.id)
            
            return (
              <div 
                key={crypto.id} 
                className={`crypto-card ${priceChange}`}
              >
                <div className="crypto-header">
                  <div className="crypto-info">
                    <img 
                      src={crypto.image} 
                      alt={crypto.name}
                      className="crypto-icon"
                    />
                    <div className="crypto-names">
                      <h3 className="crypto-name">{crypto.name}</h3>
                      <span className="crypto-symbol">
                        {crypto.symbol.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <div className="market-cap-rank">
                    #{crypto.market_cap_rank}
                  </div>
                </div>

                <div className="crypto-price">
                  <div className="price-amount">
                    {formatCurrency(crypto.current_price)}
                  </div>
                  <div className="price-change">
                    {formatPercentage(crypto.price_change_percentage_24h)}
                  </div>
                </div>

                <div className="crypto-stats">
                  <div className="stat">
                    <span className="stat-label">Market Cap:</span>
                    <span className="stat-value">
                      ${(crypto.market_cap / 1e9).toFixed(2)}B
                    </span>
                  </div>
                  <div className="stat">
                    <span className="stat-label">24h Volume:</span>
                    <span className="stat-value">
                      ${(crypto.total_volume / 1e6).toFixed(2)}M
                    </span>
                  </div>
                  <div className="stat">
                    <span className="stat-label">24h High:</span>
                    <span className="stat-value positive">
                      {formatCurrency(crypto.high_24h)}
                    </span>
                  </div>
                  <div className="stat">
                    <span className="stat-label">24h Low:</span>
                    <span className="stat-value negative">
                      {formatCurrency(crypto.low_24h)}
                    </span>
                  </div>
                </div>

                {/* Price Change Indicator */}
                <div className={`price-indicator ${priceChange}`}>
                  {priceChange === 'up' && '↗ Price Up'}
                  {priceChange === 'down' && '↘ Price Down'}
                  {priceChange === 'neutral' && '→ No Change'}
                </div>
              </div>
            )
          })}
        </main>

        {/* Last Updated Footer */}
        <footer className="footer">
          <div className="footer-content">
            <p>
              Data provided by CoinGecko API • 
              Last updated: {lastUpdated ? lastUpdated.toLocaleString() : 'Never'}
            </p>
            <p>
              Auto-refreshes every 10 seconds • 
              Built with React & Vite by musmana
            </p>
          </div>
        </footer>
      </div>
    </div>
  )
}

export default App