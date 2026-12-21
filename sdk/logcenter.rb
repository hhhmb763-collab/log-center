# logcenter.rb — 日志中心 Ruby 接入（单文件，仅标准库）
# 用法：require_relative 'logcenter'
#       LogCenter.init('lc_app_你的密钥', '1.0.0')
#       LogCenter.info('app', '启动完成')
#       LogCenter.error('net', '请求超时', e)
require 'net/http'
require 'json'
require 'securerandom'

module LogCenter
  URL = URI('https://log.700370.xyz/api/v1/ingest')
  @api_key = ''
  @app_version = ''
  @session = SecureRandom.hex(4)

  class << self
    def init(key, version = '')
      @api_key = key
      @app_version = version
    end

    def log(level, tag, message, stack = nil)
      return if @api_key.empty?

      body = { level: level, tag: tag, message: message.to_s,
               app_version: @app_version, session_id: @session, os: RUBY_PLATFORM }
      body[:stack] = stack if stack
      Thread.new do
        begin
          req = Net::HTTP::Post.new(URL)
          req['Authorization'] = "Bearer #{@api_key}"
          req['Content-Type'] = 'application/json'
          req['User-Agent'] = 'LogCenter-SDK/1.0 (Ruby)'
          req.body = JSON.generate(body)
          Net::HTTP.start(URL.host, URL.port, use_ssl: true,
                          open_timeout: 5, read_timeout: 5) { |http| http.request(req) }
        rescue StandardError
          nil # 日志上报失败不影响业务
        end
      end
    end

    def debug(tag, msg) = log('debug', tag, msg)
    def info(tag, msg) = log('info', tag, msg)
    def warn(tag, msg) = log('warn', tag, msg)

    def error(tag, msg, exc = nil)
      log('error', tag, msg, exc && (exc.backtrace || []).join("\n"))
    end

    def fatal(tag, msg, exc = nil)
      log('fatal', tag, msg, exc && (exc.backtrace || []).join("\n"))
    end
  end
end
