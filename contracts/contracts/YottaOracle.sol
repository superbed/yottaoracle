// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract YottaOracle {
    struct Feed { string symbol; uint256 price; uint256 updatedAt; address reporter; }
    mapping(string => Feed) public feeds;
    string[] public symbols;
    mapping(string => bool) private listed;
    address public owner;
    mapping(address => bool) public reporters;
    constructor() { owner = msg.sender; reporters[msg.sender] = true; }
    function addReporter(address r) external { require(msg.sender == owner); reporters[r] = true; }
    function report(string calldata symbol, uint256 price) external {
        require(reporters[msg.sender], "not reporter");
        if (!listed[symbol]) { symbols.push(symbol); listed[symbol] = true; }
        feeds[symbol] = Feed(symbol, price, block.timestamp, msg.sender);
    }
    function getPrice(string calldata symbol) external view returns (uint256 price, uint256 updatedAt) {
        return (feeds[symbol].price, feeds[symbol].updatedAt);
    }
    function getFeed(string calldata symbol) external view returns (Feed memory) { return feeds[symbol]; }
    function totalFeeds() external view returns (uint256) { return symbols.length; }

    // ── PUBLIC: open price reporting (no whitelist) ───────────────
    event OpenReport(address indexed reporter, string symbol, uint256 price);
    function openReport(string calldata symbol, uint256 price) external {
        if (!listed[symbol]) { symbols.push(symbol); listed[symbol] = true; }
        feeds[symbol] = Feed(symbol, price, block.timestamp, msg.sender);
        emit OpenReport(msg.sender, symbol, price);
    }

}