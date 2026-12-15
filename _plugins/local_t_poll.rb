# Local voting for the Jekyll preview. GitHub Pages uses the configured Worker.
require "jekyll/commands/serve/servlet"
require "json"
require "pstore"

module LocalTPoll
  ANSWERS = %w[1T 2T 3T Others].freeze
  STORE = PStore.new(ENV.fetch("T_POLL_PREVIEW_STORE", File.expand_path("../.t-poll.pstore", __dir__)), true)

  def do_POST(request, response)
    return super unless request.path == "/api/t-poll"

    response["Content-Type"] = "application/json"
    response["Cache-Control"] = "no-store"
    if request["content-type"] != "application/json" || request.body.to_s.bytesize > 512
      raise WEBrick::HTTPStatus::BadRequest
    end
    ballot = JSON.parse(request.body)
    unless ballot.is_a?(Hash) && ballot["id"].to_s.match?(/\A[0-9a-f-]{36}\z/) && ANSWERS.include?(ballot["answer"])
      raise WEBrick::HTTPStatus::BadRequest
    end

    response.body = STORE.transaction do
      counts = STORE[:counts] ||= ANSWERS.to_h { |answer| [answer, 0] }
      id = ballot.fetch("id")
      unless STORE.root?(id)
        STORE[id] = ballot.fetch("answer")
        counts[STORE[id]] += 1
      end
      JSON.generate(selected: STORE[id], counts: counts)
    end
  rescue JSON::ParserError
    raise WEBrick::HTTPStatus::BadRequest
  end
end

Jekyll::Commands::Serve::Servlet.prepend(LocalTPoll)
